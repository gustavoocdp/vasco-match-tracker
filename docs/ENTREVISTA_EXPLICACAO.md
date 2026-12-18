# Dossiê Técnico e Roteiro de Entrevista — VasCheckin (`vasco-match-tracker`)

## 1. Pitch de 90 Segundos
O **VasCheckin** é uma aplicação full-stack (React 19 + TypeScript + Vite no front-end; FastAPI + SQLAlchemy 2 + Neon PostgreSQL no back-end) para rastreamento de presença em estádios, retrospecto esportivo e controle financeiro de jogos do CR Vasco da Gama.  
O maior desafio arquitetural do projeto é operar em **ambiente 100% serverless** (Vercel Functions + Neon PostgreSQL) mantendo disponibilidade instantânea mesmo em **redes móveis instáveis de estádio**. Para isso, combinamos **resiliência de conexão no back-end** (`pool_pre_ping`, reciclagem, `connect_timeout` e *retry* com *backoff* exponencial para absorver *cold starts* do Neon) com **estratégia Stale-While-Revalidate (SWR) no front-end** (`localStorage` com `savedAt`, `AbortController` com timeout explícito e *retries* idempotentes em `GET`), garantindo renderização imediata sem bloquear a UI.

---

## 2. Arquitetura Completa e Fluxo SWR

```mermaid
flowchart LR
    U["Usuario no Estadio (PWA / Browser)"] -->|1. Leitura instantanea| C["localStorage (SWR: partidas, stats, savedAt)"]
    U -->|2. Revalidacao GET + AbortController| V["Vercel Edge / Rewrites (/api/*)"]
    V --> API["FastAPI Serverless (api/index.py -> backend/app/main.py)"]
    API -->|3. Retry c/ Backoff + Pool| DB[("Neon PostgreSQL (Serverless)")]
    API -->|4. OAuth2 + JWT| G["Google Identity Services"]
```

### Decisões de Resiliência
- **Back-end (`backend/app/database.py` & `backend/app/main.py`):**
  - `pool_pre_ping=True`, `pool_recycle=300`, `pool_size=5`, `max_overflow=5`, `pool_timeout=15` e `connect_timeout=10` para evitar conexões zumbis quando o Neon suspende por inatividade.
  - `run_with_db_retry` (até 3 tentativas com *backoff* exponencial curto) absorve *cold starts* do Neon sem devolver erro `500` ao cliente.
  - Endpoint `GET /health` executa `SELECT 1` via `run_with_db_retry`, retornando `200` ou `503`.
- **Front-end (`frontend/src/App.tsx` & `vercel.json`):**
  - **Stale-While-Revalidate (SWR):** `carregarDados` lê primeiro o cache em memória ou `localStorage` (`vascheckin_swr_v1:` com `savedAt`), renderiza a tela imediatamente e revalida em background.
  - **`AbortController` + Retry:** `fetchComRetry` aplica timeout explícito (`10s` padrão, `8s` em `/auth/verify`) e *retry* idempotente em falhas `5xx` ou de rede.
  - **OAuth Resiliente:** `auth/verify` só limpa o token local em respostas explícitas `401`/`403`, preservando a sessão do admin durante oscilações de rede no estádio.
  - **Cache Headers (`vercel.json`):** `/assets/(.*)` com `public, max-age=31536000, immutable` e `/index.html` com `no-cache`.

---

## 3. Modelagem Relacional e Índices

```mermaid
erDiagram
    PARTIDAS {
        int id PK
        string external_id UK
        date data_jogo "IDX"
        string competicao "IDX"
        string adversario
        string adversario_logo
        string mando
        string estadio "IDX"
        string setor
        int gols_vasco
        int gols_adversario
        float valor_ingresso
        float valor_extras
        text observacoes
        boolean fui "IDX"
        string status_jogo "IDX"
        text gols_detalhes
    }
```

- **Índices estratégicos (`backend/app/models.py` e `ensure_schema_columns`):** além de `id`, `external_id` (único para idempotência do sync) e `data_jogo`, foram indexadas as colunas mais usadas em filtros e agregações (`fui`, `status_jogo`, `estadio`, `competicao`).

---

## 4. Trade-offs: PostgreSQL Serverless (Neon) vs. SQLite Local
| Critério | Neon PostgreSQL (Produção) | SQLite Local (`vasco.db`) |
| :--- | :--- | :--- |
| **Persistência Serverless** | Estado durável fora do filesystem efêmero da Vercel. | Arquivo local; seria perdido a cada cold start serverless. |
| **Latência / Cold Start** | Pode suspender após inatividade; mitigado com `pool_pre_ping` e `run_with_db_retry`. | Zero latência de rede, ideal para desenvolvimento offline. |
| **Concorrência** | Suporta múltiplas invocações simultâneas com pooling. | Lock de escrita em arquivo único. |

---

## 5. Perguntas Técnicas de Entrevista (Q&A)

1. **Como você evita erro 500 quando o banco serverless (Neon) está suspenso?**  
   Combinando `pool_pre_ping=True` e `pool_recycle=300` no SQLAlchemy com um helper de *retry* (`run_with_db_retry`) com *backoff* exponencial curto e `connect_timeout=10`, além de um `/health` que valida `SELECT 1`.

2. **Por que usar Stale-While-Revalidate (SWR) em `localStorage` no front-end?**  
   Em dias de jogo no estádio, a rede móvel oscila bastante. Com SWR (`savedAt`), o usuário vê seu histórico e estatísticas instantaneamente ao abrir o app enquanto a revalidação acontece em background com `AbortController` e *retry*.

3. **Como você garante que uma falha de rede não deslogue o administrador?**  
   O efeito de verificação (`/auth/verify`) só executa `sairAdmin()` quando o back-end responde explicitamente `401` ou `403`. Timeouts ou erros de rede mantêm o estado autenticado localmente.

4. **Como a sincronização externa evita duplicidade de partidas?**  
   A tabela `partidas` possui `external_id` com índice único (`unique=True`), permitindo *upserts* idempotentes durante o cron `/api/cron/sync`.
