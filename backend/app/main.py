from datetime import date, datetime, timezone
import json
import os
import re
from typing import List, Optional
from fastapi import Body, FastAPI, Depends, Header, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import settings
from app.database import Base, engine, ensure_schema_columns, get_db, run_with_db_retry
from app.models import Partida
from app.schemas import (
    CheckinUpdate,
    EstatisticasResponse,
    PartidaCreate,
    PartidaResponse,
    PartidaUpdate,
    SyncResponse,
)
from app.security import criar_token_sessao, verificar_admin, verificar_token_google
from app.sync import (
    BRT_TZ,
    _norm_nome_jogador,
    _normalizar_estadio,
    buscar_elenco_365scores,
    buscar_gols_partida_espn,
    buscar_jogadores_365_em_lote,
    enriquecer_gols_partidas,
    importar_historico_2019_2024,
    sincronizar_jogos_vasco,
    vincular_partidas_manuais_espn,
)

Base.metadata.create_all(bind=engine)
ensure_schema_columns()
_ultimo_auto_sync: Optional[datetime] = None

app = FastAPI(
    title="VasCheckin API",
    description="API para controle de presença, retrospecto e finanças em jogos do CR Vasco da Gama.",
    version="2.0.0",
)

origins = [origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "*"],
)


def formatar_partida(p: Partida) -> dict:
    if p.status_jogo != "finalizado":
        res = "-"
    elif p.gols_vasco > p.gols_adversario:
        res = "V"
    elif p.gols_vasco == p.gols_adversario:
        res = "E"
    else:
        res = "D"

    gols_detalhes = None
    if p.gols_detalhes:
        try:
            gols_detalhes = json.loads(p.gols_detalhes)
        except Exception:
            gols_detalhes = None

    return {
        "id": p.id,
        "external_id": p.external_id,
        "data_jogo": p.data_jogo,
        "competicao": p.competicao,
        "adversario": p.adversario,
        "adversario_logo": p.adversario_logo,
        "mando": p.mando,
        "estadio": _normalizar_estadio(p.estadio),
        "setor": p.setor,
        "gols_vasco": p.gols_vasco,
        "gols_adversario": p.gols_adversario,
        "valor_ingresso": p.valor_ingresso or 0.0,
        "valor_extras": p.valor_extras or 0.0,
        "observacoes": p.observacoes,
        "fui": bool(p.fui),
        "status_jogo": p.status_jogo or "finalizado",
        "resultado": res,
        "custo_total": round((p.valor_ingresso or 0) + (p.valor_extras or 0), 2),
        "gols_detalhes": gols_detalhes,
    }


@app.get("/", tags=["Health"])
def health_check():
    return {"status": "online", "clube": "Club de Regatas Vasco da Gama"}


@app.get("/health", tags=["Health"])
def health_db(response: Response, db: Session = Depends(get_db)):
    try:
        run_with_db_retry(lambda: db.execute(text("SELECT 1")))
        return {"status": "ok", "database": "connected"}
    except Exception:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return {"status": "degraded", "database": "unavailable"}


class GoogleAuthRequest(BaseModel):
    credential: str


@app.post("/auth/google", tags=["Auth"])
def login_google(payload: GoogleAuthRequest):
    admin = verificar_token_google(payload.credential)
    access_token = criar_token_sessao(admin)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "email": admin["email"],
        "name": admin.get("name"),
        "picture": admin.get("picture"),
    }


@app.get("/auth/verify", tags=["Auth"])
def verify_admin_session(admin: dict = Depends(verificar_admin)):
    return {
        "authenticated": True,
        "email": admin["email"],
        "name": admin.get("name"),
        "picture": admin.get("picture"),
    }


def _enriquecer_recentes(db: Session, limite: int = 10, apenas_sem_detalhes: bool = False) -> None:
    query = db.query(Partida).filter(
        Partida.fui.is_(True),
        Partida.status_jogo == "finalizado",
        Partida.external_id.isnot(None),
    )
    if apenas_sem_detalhes:
        query = query.filter(Partida.gols_detalhes.is_(None))
    finalizadas = query.order_by(Partida.data_jogo.desc()).limit(limite).all()
    if finalizadas:
        enriquecer_gols_partidas(db, finalizadas, limite=limite)


@app.get("/partidas", response_model=List[PartidaResponse], tags=["Partidas"])
def listar_partidas(
    response: Response,
    ano: Optional[int] = None,
    estadio: Optional[str] = None,
    competicao: Optional[str] = None,
    fui: Optional[bool] = None,
    incluir_futuros: bool = False,
    db: Session = Depends(get_db),
):
    if fui is True and not estadio and not competicao:
        response.headers["Cache-Control"] = "public, s-maxage=60, stale-while-revalidate=300"
    # Auto-sincroniza na primeira execução ou quando houver jogo passado ainda não finalizado (cooldown de 5 min)
    global _ultimo_auto_sync
    agora_utc = datetime.now(timezone.utc)
    hoje_brt = datetime.now(BRT_TZ).date()
    tem_sincronizados = db.query(Partida.id).filter(Partida.external_id.isnot(None)).first()
    tem_passado_aberto = (
        db.query(Partida.id)
        .filter(
            Partida.external_id.isnot(None),
            Partida.data_jogo < hoje_brt,
            Partida.status_jogo != "finalizado",
        )
        .first()
    )
    pode_auto_sync = _ultimo_auto_sync is None or (agora_utc - _ultimo_auto_sync).total_seconds() >= 300
    if not tem_sincronizados or (tem_passado_aberto and pode_auto_sync):
        try:
            _ultimo_auto_sync = agora_utc
            sincronizar_jogos_vasco(db)
        except Exception:
            pass

    if fui is True or not tem_sincronizados or (tem_passado_aberto and pode_auto_sync):
        try:
            _enriquecer_recentes(db, limite=5, apenas_sem_detalhes=True)
        except Exception:
            pass

    # Garante importação única do histórico 2019-2024 caso ainda não esteja no banco
    tem_historico_antigo = db.query(Partida.id).filter(Partida.external_id == "537072").first()
    if not tem_historico_antigo:
        try:
            importar_historico_2019_2024(db)
        except Exception:
            pass

    query = db.query(Partida)
    if estadio:
        query = query.filter(Partida.estadio.ilike(f"%{estadio}%"))
    if competicao:
        query = query.filter(Partida.competicao.ilike(f"%{competicao}%"))
    if fui is not None:
        query = query.filter(Partida.fui == fui)
    if not incluir_futuros:
        hoje = datetime.now(BRT_TZ).date()
        query = query.filter(Partida.data_jogo <= hoje)

    partidas = query.order_by(Partida.data_jogo.desc()).all()

    if ano:
        partidas = [p for p in partidas if p.data_jogo.year == ano]

    return [formatar_partida(p) for p in partidas]


@app.post(
    "/partidas",
    response_model=PartidaResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(verificar_admin)],
    tags=["Partidas"],
)
def criar_partida(payload: PartidaCreate, db: Session = Depends(get_db)):
    nova = Partida(**payload.model_dump())
    db.add(nova)
    db.commit()
    db.refresh(nova)
    return formatar_partida(nova)


@app.put(
    "/partidas/{partida_id}",
    response_model=PartidaResponse,
    dependencies=[Depends(verificar_admin)],
    tags=["Partidas"],
)
def atualizar_partida(partida_id: int, payload: PartidaUpdate, db: Session = Depends(get_db)):
    partida = db.query(Partida).filter(Partida.id == partida_id).first()
    if not partida:
        raise HTTPException(status_code=404, detail="Partida não encontrada.")

    for campo, valor in payload.model_dump(exclude_unset=True).items():
        setattr(partida, campo, valor)

    db.commit()
    db.refresh(partida)
    return formatar_partida(partida)


@app.patch(
    "/partidas/{partida_id}/checkin",
    response_model=PartidaResponse,
    dependencies=[Depends(verificar_admin)],
    tags=["Check-in"],
)
def checkin_partida(partida_id: int, payload: CheckinUpdate, db: Session = Depends(get_db)):
    partida = db.query(Partida).filter(Partida.id == partida_id).first()
    if not partida:
        raise HTTPException(status_code=404, detail="Partida não encontrada.")

    partida.fui = payload.fui
    if payload.fui:
        partida.valor_ingresso = payload.valor_ingresso
        partida.valor_extras = payload.valor_extras
        partida.observacoes = payload.observacoes
        if (
            partida.external_id
            and (partida.status_jogo or "finalizado") == "finalizado"
            and partida.gols_detalhes is None
        ):
            try:
                detalhes = buscar_gols_partida_espn(partida.external_id)
                if detalhes is not None:
                    partida.gols_detalhes = json.dumps(detalhes, ensure_ascii=False)
            except Exception:
                pass
    else:
        partida.setor = None
        partida.valor_ingresso = 0.0
        partida.valor_extras = 0.0
        partida.observacoes = None

    db.commit()
    db.refresh(partida)
    return formatar_partida(partida)


@app.delete(
    "/partidas/{partida_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(verificar_admin)],
    tags=["Partidas"],
)
def deletar_partida(partida_id: int, db: Session = Depends(get_db)):
    partida = db.query(Partida).filter(Partida.id == partida_id).first()
    if not partida:
        raise HTTPException(status_code=404, detail="Partida não encontrada.")

    db.delete(partida)
    db.commit()


@app.post(
    "/sync",
    response_model=SyncResponse,
    dependencies=[Depends(verificar_admin)],
    tags=["Sync"],
)
def sincronizar_manual(season: Optional[int] = None, db: Session = Depends(get_db)):
    try:
        vincular_partidas_manuais_espn(db)
        res = sincronizar_jogos_vasco(db, season=season)
        finalizadas = (
            db.query(Partida)
            .filter(Partida.fui.is_(True), Partida.status_jogo == "finalizado")
            .order_by(Partida.data_jogo.desc())
            .all()
        )
        enriquecer_gols_partidas(db, finalizadas, limite=25)
        return res
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Falha ao sincronizar jogos: {exc}")


@app.post(
    "/sync/historico",
    dependencies=[Depends(verificar_admin)],
    tags=["Sync"],
)
def sincronizar_historico(db: Session = Depends(get_db)):
    try:
        return importar_historico_2019_2024(db)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Falha ao importar histórico: {exc}")


@app.get("/cron/sync", response_model=SyncResponse, tags=["Sync"])
def sincronizar_cron(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    cron_secret = os.getenv("CRON_SECRET")
    if cron_secret and authorization != f"Bearer {cron_secret}":
        raise HTTPException(status_code=401, detail="Não autorizado.")
    try:
        res = sincronizar_jogos_vasco(db)
        _enriquecer_recentes(db, limite=15)
        return res
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Falha ao sincronizar jogos: {exc}")


@app.get(
    "/backup/json",
    tags=["Backup"],
)
def exportar_backup_json(db: Session = Depends(get_db)):
    partidas = db.query(Partida).order_by(Partida.data_jogo.desc()).all()
    payload = {
        "app": "VasCheckin",
        "exported_at": datetime.now(BRT_TZ).isoformat(),
        "total": len(partidas),
        "partidas": [
            {
                "external_id": p.external_id,
                "data_jogo": p.data_jogo.isoformat(),
                "competicao": p.competicao,
                "adversario": p.adversario,
                "adversario_logo": p.adversario_logo,
                "mando": p.mando,
                "estadio": p.estadio,
                "gols_vasco": p.gols_vasco,
                "gols_adversario": p.gols_adversario,
                "valor_ingresso": p.valor_ingresso or 0.0,
                "valor_extras": p.valor_extras or 0.0,
                "observacoes": p.observacoes,
                "fui": bool(p.fui),
                "status_jogo": p.status_jogo or "finalizado",
                "gols_detalhes": json.loads(p.gols_detalhes) if p.gols_detalhes else None,
            }
            for p in partidas
        ],
    }
    conteudo = json.dumps(payload, ensure_ascii=False, indent=2)
    nome_arquivo = f"vascheckin-backup-{datetime.now(BRT_TZ).date().isoformat()}.json"
    return Response(
        content=conteudo,
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="{nome_arquivo}"'},
    )


@app.post(
    "/backup/restore",
    dependencies=[Depends(verificar_admin)],
    tags=["Backup"],
)
def restaurar_backup_json(payload: dict = Body(...), db: Session = Depends(get_db)):
    itens = payload.get("partidas") or []
    criados = 0
    atualizados = 0

    for item in itens:
        ext_id = item.get("external_id")
        data_jogo_val = date.fromisoformat(item["data_jogo"])
        existente = None
        if ext_id:
            existente = db.query(Partida).filter(Partida.external_id == ext_id).first()
        if not existente:
            existente = (
                db.query(Partida)
                .filter(Partida.data_jogo == data_jogo_val, Partida.adversario == item["adversario"])
                .first()
            )

        gols_det = item.get("gols_detalhes")
        gols_det_str = json.dumps(gols_det, ensure_ascii=False) if isinstance(gols_det, dict) else None

        if existente:
            existente.fui = bool(item.get("fui", existente.fui))
            existente.valor_ingresso = float(item.get("valor_ingresso", existente.valor_ingresso or 0.0))
            existente.valor_extras = float(item.get("valor_extras", existente.valor_extras or 0.0))
            existente.observacoes = item.get("observacoes", existente.observacoes)
            if gols_det_str and not existente.gols_detalhes:
                existente.gols_detalhes = gols_det_str
            atualizados += 1
        else:
            nova = Partida(
                external_id=ext_id,
                data_jogo=data_jogo_val,
                competicao=item["competicao"],
                adversario=item["adversario"],
                adversario_logo=item.get("adversario_logo"),
                mando=item["mando"],
                estadio=item["estadio"],
                gols_vasco=int(item.get("gols_vasco", 0)),
                gols_adversario=int(item.get("gols_adversario", 0)),
                valor_ingresso=float(item.get("valor_ingresso", 0.0)),
                valor_extras=float(item.get("valor_extras", 0.0)),
                observacoes=item.get("observacoes"),
                fui=bool(item.get("fui", True)),
                status_jogo=item.get("status_jogo", "finalizado"),
                gols_detalhes=gols_det_str,
            )
            db.add(nova)
            criados += 1

    db.commit()
    return {"criados": criados, "atualizados": atualizados, "total_processados": len(itens)}


@app.get("/estatisticas", response_model=EstatisticasResponse, tags=["Analytics"])
def obter_estatisticas(
    response: Response,
    ano: Optional[int] = None,
    competicao: Optional[str] = None,
    estadio: Optional[str] = None,
    db: Session = Depends(get_db),
):
    response.headers["Cache-Control"] = "public, s-maxage=60, stale-while-revalidate=300"
    todas_base = db.query(Partida).order_by(Partida.data_jogo.desc()).all()

    opcoes_competicoes = sorted(
        {p.competicao for p in todas_base if p.fui and p.competicao}
    )
    opcoes_estadios = sorted(
        {_normalizar_estadio(p.estadio) for p in todas_base if p.fui and p.estadio}
    )

    todas = todas_base
    if ano:
        todas = [p for p in todas if p.data_jogo.year == ano]

    presentes_sem_filtro_extra = [p for p in todas if p.fui]
    if competicao:
        todas = [p for p in todas if competicao.lower() in (p.competicao or "").lower()]
    if estadio:
        todas = [p for p in todas if estadio.lower() in _normalizar_estadio(p.estadio).lower()]

    presentes = [p for p in todas if p.fui]
    finalizadas_presentes = [p for p in presentes if (p.status_jogo or "finalizado") == "finalizado"]

    total = len(finalizadas_presentes)
    vitorias = sum(1 for p in finalizadas_presentes if p.gols_vasco > p.gols_adversario)
    empates = sum(1 for p in finalizadas_presentes if p.gols_vasco == p.gols_adversario)
    derrotas = total - vitorias - empates

    pontos_conquistados = (vitorias * 3) + empates
    pontos_possiveis = total * 3
    aproveitamento = round((pontos_conquistados / pontos_possiveis * 100), 1) if pontos_possiveis > 0 else 0.0

    gols_pro = sum(p.gols_vasco for p in finalizadas_presentes)
    gols_contra = sum(p.gols_adversario for p in finalizadas_presentes)

    investimento = round(sum((p.valor_ingresso or 0) + (p.valor_extras or 0) for p in presentes), 2)
    ticket_medio = round(investimento / len(presentes), 2) if presentes else 0.0

    # Sequências atuais (da mais recente para a mais antiga)
    invicto = 0
    for p in finalizadas_presentes:
        if p.gols_vasco >= p.gols_adversario:
            invicto += 1
        else:
            break

    vitorias_atual = 0
    for p in finalizadas_presentes:
        if p.gols_vasco > p.gols_adversario:
            vitorias_atual += 1
        else:
            break

    # Recordes históricos (ordem cronológica: da mais antiga para a mais recente)
    maior_invicta = 0
    maior_vitorias = 0
    seq_inv_tmp = 0
    seq_vit_tmp = 0
    vitorias_lista: list[dict] = []

    for p in reversed(finalizadas_presentes):
        if p.gols_vasco >= p.gols_adversario:
            seq_inv_tmp += 1
            if seq_inv_tmp > maior_invicta:
                maior_invicta = seq_inv_tmp
        else:
            seq_inv_tmp = 0

        if p.gols_vasco > p.gols_adversario:
            seq_vit_tmp += 1
            if seq_vit_tmp > maior_vitorias:
                maior_vitorias = seq_vit_tmp
            vitorias_lista.append({
                "adversario": p.adversario,
                "placar": f"{p.gols_vasco} x {p.gols_adversario}",
                "gols_vasco": p.gols_vasco,
                "saldo": p.gols_vasco - p.gols_adversario,
                "data_jogo": p.data_jogo.isoformat(),
                "adversario_logo": p.adversario_logo,
            })
        else:
            seq_vit_tmp = 0

    vitorias_lista.sort(
        key=lambda v: (v["saldo"], v["gols_vasco"], v["data_jogo"]),
        reverse=True,
    )
    maiores_vitorias = [
        {k: v[k] for k in ("adversario", "placar", "gols_vasco", "data_jogo", "adversario_logo")}
        for v in vitorias_lista[:3]
    ]
    maior_vitoria = maiores_vitorias[0] if maiores_vitorias else None

    def _acumular_grupo(mapa: dict, chave: str, p: Partida):
        if chave not in mapa:
            mapa[chave] = {"jogos": 0, "vitorias": 0, "empates": 0, "derrotas": 0}
        mapa[chave]["jogos"] += 1
        if p.gols_vasco > p.gols_adversario:
            mapa[chave]["vitorias"] += 1
        elif p.gols_vasco == p.gols_adversario:
            mapa[chave]["empates"] += 1
        else:
            mapa[chave]["derrotas"] += 1

    # Agrupamento por estádio, competição, mando e estatísticas de jogadores
    por_estadio = {}
    por_competicao = {}
    por_mando = {}
    adversarios_map = {}
    jogos_por_jogador: dict[str, int] = {}
    titulares_por_jogador: dict[str, int] = {}
    reservas_por_jogador: dict[str, int] = {}
    gols_por_jogador: dict[str, int] = {}
    assists_por_jogador: dict[str, int] = {}
    info_por_jogador: dict[str, dict] = {}
    partidas_por_jogador: dict[str, list[int]] = {}
    pontos_por_jogador: dict[str, int] = {}
    partidas_gol_por_jogador: dict[str, list[int]] = {}
    partidas_ast_por_jogador: dict[str, list[int]] = {}
    gols_apos_80 = 0

    for p in finalizadas_presentes:
        _acumular_grupo(por_estadio, _normalizar_estadio(p.estadio), p)
        _acumular_grupo(por_competicao, p.competicao, p)
        _acumular_grupo(por_mando, p.mando, p)
        pts_p = 3 if p.gols_vasco > p.gols_adversario else (1 if p.gols_vasco == p.gols_adversario else 0)

        if p.gols_detalhes:
            try:
                det = json.loads(p.gols_detalhes)
            except Exception:
                det = {}

            for nome_info, meta in (det.get("jogadores_info") or {}).items():
                if nome_info not in info_por_jogador:
                    info_por_jogador[nome_info] = meta

            for nome in det.get("elenco_vasco") or []:
                jogos_por_jogador[nome] = jogos_por_jogador.get(nome, 0) + 1
                pontos_por_jogador[nome] = pontos_por_jogador.get(nome, 0) + pts_p
                lista_p = partidas_por_jogador.setdefault(nome, [])
                if p.id not in lista_p:
                    lista_p.append(p.id)

            for nome in det.get("titulares_vasco") or []:
                titulares_por_jogador[nome] = titulares_por_jogador.get(nome, 0) + 1

            for nome in det.get("reservas_vasco") or []:
                reservas_por_jogador[nome] = reservas_por_jogador.get(nome, 0) + 1

            for gol in det.get("vasco") or []:
                min_str = (gol.get("minuto") or "").strip()
                m_min = re.match(r"^(\d+)", min_str)
                if m_min and int(m_min.group(1)) >= 80:
                    gols_apos_80 += 1

                nome_gol = (gol.get("jogador") or "").strip()
                if not nome_gol or "(GC)" in nome_gol:
                    continue
                nome_limpo = nome_gol.replace(" (P)", "").strip()
                gols_por_jogador[nome_limpo] = gols_por_jogador.get(nome_limpo, 0) + 1
                lista_g = partidas_gol_por_jogador.setdefault(nome_limpo, [])
                if p.id not in lista_g:
                    lista_g.append(p.id)

            for ast in det.get("assistencias_vasco") or []:
                nome_ast = (ast.get("jogador") or "").strip()
                qtd_ast = int(ast.get("assistencias") or 0)
                if nome_ast and qtd_ast > 0:
                    assists_por_jogador[nome_ast] = assists_por_jogador.get(nome_ast, 0) + qtd_ast
                    lista_a = partidas_ast_por_jogador.setdefault(nome_ast, [])
                    if p.id not in lista_a:
                        lista_a.append(p.id)

        adv = p.adversario
        if adv not in adversarios_map:
            adversarios_map[adv] = {
                "adversario": adv,
                "adversario_logo": p.adversario_logo,
                "jogos": 0,
                "vitorias": 0,
                "empates": 0,
                "derrotas": 0,
                "gols_pro": 0,
                "gols_contra": 0,
            }
        item = adversarios_map[adv]
        if not item["adversario_logo"] and p.adversario_logo:
            item["adversario_logo"] = p.adversario_logo
        item["jogos"] += 1
        item["gols_pro"] += p.gols_vasco
        item["gols_contra"] += p.gols_adversario
        if p.gols_vasco > p.gols_adversario:
            item["vitorias"] += 1
        elif p.gols_vasco == p.gols_adversario:
            item["empates"] += 1
        else:
            item["derrotas"] += 1

    por_competicao_ordenado = dict(
        sorted(por_competicao.items(), key=lambda x: x[1]["jogos"], reverse=True)
    )
    ranking_adversarios = sorted(
        adversarios_map.values(),
        key=lambda x: (x["jogos"], x["vitorias"], x["gols_pro"] - x["gols_contra"]),
        reverse=True,
    )

    estadio_mais_visitado = None
    if por_estadio:
        nome_top, dados_top = max(por_estadio.items(), key=lambda x: x[1]["jogos"])
        estadio_mais_visitado = {"nome": nome_top, "jogos": dados_top["jogos"]}

    ultimo_resultado = None
    if finalizadas_presentes:
        ult = finalizadas_presentes[0]
        res_ult = "V" if ult.gols_vasco > ult.gols_adversario else ("E" if ult.gols_vasco == ult.gols_adversario else "D")
        ultimo_resultado = {
            "resultado": res_ult,
            "placar": f"{ult.gols_vasco} x {ult.gols_adversario}",
            "adversario": ult.adversario,
        }

    try:
        elenco_365 = buscar_elenco_365scores()
    except Exception:
        elenco_365 = {}

    top_vistos_raw = sorted(jogos_por_jogador.items(), key=lambda x: (-x[1], x[0]))[:15]
    top_art_raw = sorted(gols_por_jogador.items(), key=lambda x: (-x[1], x[0]))[:15]
    top_ast_raw = sorted(assists_por_jogador.items(), key=lambda x: (-x[1], x[0]))[:15]

    todos_ga = set(gols_por_jogador.keys()) | set(assists_por_jogador.keys())
    top_ga_raw = sorted(
        todos_ga,
        key=lambda nome: (
            -(gols_por_jogador.get(nome, 0) + assists_por_jogador.get(nome, 0)),
            -gols_por_jogador.get(nome, 0),
            nome,
        ),
    )[:15]

    nomes_destaque = (
        [n for n, _ in top_vistos_raw]
        + [n for n, _ in top_art_raw]
        + [n for n, _ in top_ast_raw]
        + top_ga_raw
    )
    faltantes_365 = [n for n in dict.fromkeys(nomes_destaque) if _norm_nome_jogador(n) not in elenco_365]
    try:
        extras_365 = buscar_jogadores_365_em_lote(faltantes_365) if faltantes_365 else {}
    except Exception:
        extras_365 = {}

    def _meta_jogador(nome: str, valor: int) -> dict:
        meta_espn = info_por_jogador.get(nome) or {}
        chave = _norm_nome_jogador(nome)
        meta_365 = elenco_365.get(chave) or extras_365.get(chave) or {}
        pos_espn = meta_espn.get("pos") or "JOG"
        pos_365 = meta_365.get("pos") or "JOG"
        posicao = pos_365 if pos_espn == "JOG" and pos_365 != "JOG" else pos_espn
        foto = meta_365.get("foto") or meta_espn.get("foto")
        jogos_j = jogos_por_jogador.get(nome, 0)
        media = round(valor / jogos_j, 2) if jogos_j > 0 else 0.0
        aprov_j = round((pontos_por_jogador.get(nome, 0) / (jogos_j * 3)) * 100) if jogos_j > 0 else 0
        return {
            "posicao": posicao,
            "foto": foto,
            "jogos_em_campo": jogos_j,
            "media_por_jogo": media,
            "aproveitamento": aprov_j,
            "partida_ids": partidas_por_jogador.get(nome, []),
        }

    jogadores_mais_vistos = [
        {
            "jogador": nome,
            "jogos": qtd,
            "titulares": titulares_por_jogador.get(nome, 0),
            "reservas": reservas_por_jogador.get(nome, 0),
            **_meta_jogador(nome, qtd),
        }
        for nome, qtd in top_vistos_raw
    ]
    artilheiros_vasco = [
        {
            "jogador": nome,
            "gols": qtd,
            **_meta_jogador(nome, qtd),
            "partida_ids": partidas_gol_por_jogador.get(nome, []),
        }
        for nome, qtd in top_art_raw
    ]
    assistencias_vasco = [
        {
            "jogador": nome,
            "assistencias": qtd,
            **_meta_jogador(nome, qtd),
            "partida_ids": partidas_ast_por_jogador.get(nome, []),
        }
        for nome, qtd in top_ast_raw
    ]
    participacoes_gols = [
        {
            "jogador": nome,
            "gols": gols_por_jogador.get(nome, 0),
            "assistencias": assists_por_jogador.get(nome, 0),
            "total": gols_por_jogador.get(nome, 0) + assists_por_jogador.get(nome, 0),
            **_meta_jogador(nome, gols_por_jogador.get(nome, 0) + assists_por_jogador.get(nome, 0)),
            "partida_ids": list(dict.fromkeys(partidas_gol_por_jogador.get(nome, []) + partidas_ast_por_jogador.get(nome, []))),
        }
        for nome in top_ga_raw
    ]

    clean_sheets = sum(1 for p in finalizadas_presentes if p.gols_adversario == 0)
    clean_sheets_pct = round((clean_sheets / total) * 100, 1) if total > 0 else 0.0
    jogos_sem_marcar = sum(1 for p in finalizadas_presentes if p.gols_vasco == 0)
    jogos_sem_marcar_pct = round((jogos_sem_marcar / total) * 100, 1) if total > 0 else 0.0
    media_gols_pro = round(gols_pro / total, 2) if total > 0 else 0.0
    media_gols_contra = round(gols_contra / total, 2) if total > 0 else 0.0
    custo_por_ponto = round(investimento / pontos_conquistados, 2) if pontos_conquistados > 0 else 0.0
    custo_por_gol = round(investimento / gols_pro, 2) if gols_pro > 0 else 0.0

    candidatos_fregues = [a for a in ranking_adversarios if a["jogos"] >= 2] or ranking_adversarios
    maior_fregues = None
    if candidatos_fregues:
        top_freg = max(
            candidatos_fregues,
            key=lambda a: (
                a["vitorias"] - a["derrotas"],
                a["vitorias"],
                (a["vitorias"] * 3 + a["empates"]) / (a["jogos"] * 3),
                a["gols_pro"] - a["gols_contra"],
            ),
        )
        if top_freg["vitorias"] > 0:
            aprov_freg = round(((top_freg["vitorias"] * 3 + top_freg["empates"]) / (top_freg["jogos"] * 3)) * 100)
            maior_fregues = {
                "adversario": top_freg["adversario"],
                "adversario_logo": top_freg["adversario_logo"],
                "jogos": top_freg["jogos"],
                "vitorias": top_freg["vitorias"],
                "empates": top_freg["empates"],
                "derrotas": top_freg["derrotas"],
                "aproveitamento": aprov_freg,
            }

    heatmap_presenca = []
    for p in reversed(finalizadas_presentes):
        res_h = "V" if p.gols_vasco > p.gols_adversario else ("E" if p.gols_vasco == p.gols_adversario else "D")
        heatmap_presenca.append(
            {
                "data_jogo": p.data_jogo.isoformat(),
                "resultado": res_h,
                "adversario": p.adversario,
                "placar": f"{p.gols_vasco} x {p.gols_adversario}",
                "estadio": _normalizar_estadio(p.estadio),
            }
        )

    hoje = datetime.now(BRT_TZ).date()
    elegiveis_checkin = [p for p in todas_base if p.data_jogo <= hoje]

    return {
        "total_jogos": total,
        "vitorias": vitorias,
        "empates": empates,
        "derrotas": derrotas,
        "aproveitamento_percentual": aproveitamento,
        "gols_pro": gols_pro,
        "gols_contra": gols_contra,
        "saldo_gols": gols_pro - gols_contra,
        "investimento_total": investimento,
        "ticket_medio": ticket_medio,
        "sequencia_invicta_atual": invicto,
        "sequencia_vitorias_atual": vitorias_atual,
        "maior_sequencia_invicta": maior_invicta,
        "maior_sequencia_vitorias": maior_vitorias,
        "maior_vitoria": maior_vitoria,
        "maiores_vitorias": maiores_vitorias,
        "estadio_mais_visitado": estadio_mais_visitado,
        "ultimo_resultado": ultimo_resultado,
        "clean_sheets": clean_sheets,
        "clean_sheets_pct": clean_sheets_pct,
        "jogos_sem_marcar": jogos_sem_marcar,
        "jogos_sem_marcar_pct": jogos_sem_marcar_pct,
        "media_gols_pro": media_gols_pro,
        "media_gols_contra": media_gols_contra,
        "gols_apos_80": gols_apos_80,
        "custo_por_ponto": custo_por_ponto,
        "custo_por_gol": custo_por_gol,
        "maior_fregues": maior_fregues,
        "opcoes_competicoes": opcoes_competicoes,
        "opcoes_estadios": opcoes_estadios,
        "por_estadio": por_estadio,
        "por_competicao": por_competicao_ordenado,
        "por_mando": por_mando,
        "ranking_adversarios": ranking_adversarios,
        "jogadores_mais_vistos": jogadores_mais_vistos,
        "artilheiros_vasco": artilheiros_vasco,
        "assistencias_vasco": assistencias_vasco,
        "participacoes_gols": participacoes_gols,
        "heatmap_presenca": heatmap_presenca,
        "total_sincronizados": len(elegiveis_checkin),
        "total_pendentes": sum(1 for p in elegiveis_checkin if not p.fui),
    }
