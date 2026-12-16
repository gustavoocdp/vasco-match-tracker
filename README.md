# ⚽ VasCheckin (`vasco-match-tracker`)

Aplicação Full-Stack (PWA) para registro, acompanhamento e análise de presença em estádios, aproveitamento esportivo e gastos financeiros em eventos/partidas do **Club de Regatas Vasco da Gama**.

🔗 **Aplicação ao vivo:** [vasco-match-tracker.vercel.app](https://vasco-match-tracker.vercel.app)

---

## 🎯 Visão Geral

O **VasCheckin** centraliza o histórico de partidas e a participação presencial do torcedor em um painel único:
- **Dashboard de Estatísticas:** Cálculo agregado de total de partidas, aproveitamento percentual, saldo de vitórias/empates/derrotas e investimento total (ingressos + extras).
- **Histórico & Filtros:** Listagem cronológica com filtragem por temporada, competição e estádio, além de detalhes de gols (`gols_detalhes`).
- **Autenticação & Modo Admin:** Login via Google OAuth (`@react-oauth/google` + `google-auth`) com emissão de JWT (`PyJWT`) para operações de escrita (criação, edição e exclusão), mantendo a leitura pública segura.
- **Sincronização Automatizada:** Rotina `/api/cron/sync` para atualização de partidas agendadas, ao vivo e finalizadas.

---

## 🏗️ Arquitetura Full-Stack

```mermaid
flowchart LR
    User["Navegador / PWA (React 19 + Vite 8 + Tailwind v4)"] -->|HTTPS / REST + JWT| API["Backend API (FastAPI + SQLAlchemy 2)"]
    API -->|psycopg / Pool| DB[("Neon PostgreSQL (Produção)")]
    API -->|Fallback Local| SQLite[("SQLite (vasco.db)")]
    Cron["Vercel Cron (06:00 UTC)"] -->|GET /api/cron/sync| API
```

### Stack Tecnológica
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion, `@react-oauth/google`.
- **Backend:** Python, FastAPI, SQLAlchemy 2, Pydantic, `psycopg` (PostgreSQL), `google-auth`, `PyJWT`.
- **Banco de Dados:** PostgreSQL serverless (**Neon**) em produção; **SQLite** (`vasco.db`) para desenvolvimento local.

### Estrutura de Diretórios
- `frontend/` — Interface SPA/PWA em React + TypeScript.
- `backend/` — API RESTful em FastAPI, modelos SQLAlchemy, segurança JWT/OAuth e rotina de sync.
- `api/` — Entrypoint serverless (`api/index.py`) para roteamento na Vercel.

---

## 🗄️ Modelagem Relacional (PostgreSQL)

A entidade central persistida via SQLAlchemy (`backend/app/models.py`) é a tabela `partidas`, projetada para suportar tanto registros manuais quanto sincronização idempotente via `external_id`:

| Coluna | Tipo | Constraints / Índices | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `Integer` | `PRIMARY KEY`, `INDEX` | Identificador interno |
| `external_id` | `String(64)` | `UNIQUE`, `NULLABLE`, `INDEX` | Chave externa para evitar duplicidade no sync |
| `data_jogo` | `Date` | `NOT NULL`, `INDEX` | Data da partida (usada em ordenação e filtros) |
| `competicao` | `String(80)` | `NOT NULL` | Nome da competição |
| `adversario` | `String(100)` | `NOT NULL` | Nome do adversário |
| `adversario_logo` | `String(255)` | `NULLABLE` | URL do escudo do adversário |
| `mando` | `String(20)` | `NOT NULL` | `Casa`, `Fora` ou `Neutro` |
| `estadio` | `String(100)` | `NOT NULL` | Nome do estádio |
| `setor` | `String(60)` | `NULLABLE` | Setor ocupado no estádio |
| `gols_vasco` | `Integer` | `NOT NULL`, `DEFAULT 0` | Placar do Vasco |
| `gols_adversario` | `Integer` | `NOT NULL`, `DEFAULT 0` | Placar do adversário |
| `valor_ingresso` | `Float` | `DEFAULT 0.0` | Custo do ingresso |
| `valor_extras` | `Float` | `DEFAULT 0.0` | Gastos extras no evento |
| `observacoes` | `Text` | `NULLABLE` | Anotações livres |
| `fui` | `Boolean` | `NOT NULL`, `DEFAULT False` | Flag de presença física |
| `status_jogo` | `String(20)` | `NOT NULL`, `DEFAULT 'finalizado'` | `agendado`, `ao_vivo` ou `finalizado` |
| `gols_detalhes` | `Text` | `NULLABLE` | JSON com autores e minutos dos gols |

---

## 🚀 Decisões de Deploy (Vercel + Render / Neon)

- **Vercel (`vercel.json`):** Serve o build estático do frontend (`frontend/dist`) e redireciona `/api/(.*)` para a função serverless `api/index.py`, além de agendar o cron diário `/api/cron/sync` (`0 6 * * *`).
- **Render (Backend dedicado):** Alternativa/complemento para execução contínua da API FastAPI sem cold starts de funções serverless.
- **Neon PostgreSQL:** Banco serverless com suporte a conexões via `psycopg`, isolando o ambiente de produção do `vasco.db` local.

---

## 💻 Setup Local

### 1. Clonar o repositório
```powershell
git clone https://github.com/gustavoocdp/vasco-match-tracker.git
cd vasco-match-tracker
```

### 2. Configurar variáveis de ambiente
Copie `.env.example` para `.env` (ou configure `backend/.env` e `frontend/.env`) sem commitar valores reais:
- **Backend:** `DATABASE_URL` (ex: `sqlite:///./vasco.db` ou string Neon), `GOOGLE_CLIENT_ID`, `ADMIN_EMAIL`, `JWT_SECRET`, `CORS_ORIGINS`, `CRON_SECRET`.
- **Frontend:** `VITE_API_URL` (ex: `http://127.0.0.1:8000`), `VITE_GOOGLE_CLIENT_ID`.

### 3. Rodar o Backend
```powershell
cd c:\Projetos\vasco-match-tracker\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r ..\requirements.txt
uvicorn app.main:app --reload
```

### 4. Rodar o Frontend
```powershell
cd c:\Projetos\vasco-match-tracker\frontend
npm install
npm run dev
```

---

## 👨‍💻 Autor

Desenvolvido por **Gustavo Carvalho de Paiva** — Estudante de Engenharia da Computação (Universidade Veiga de Almeida).
