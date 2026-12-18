# Contexto do Projeto — vasco-match-tracker

- **Stack:** Frontend em React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + Motion + `@react-oauth/google`; Backend em FastAPI + SQLAlchemy 2 + `psycopg` (PostgreSQL/Neon) + `google-auth` + PyJWT; Banco local SQLite (`vasco.db` / `backend/vasco.db`).
- **Hospedagem:** Vercel (`vercel.json` servindo `frontend/dist` e serverless `api/index.py` com cron diário `/api/cron/sync`).
- **Pontos Críticos:**
  - **OAuth & JWT:** Login Google via `@react-oauth/google` no front e validação `google-auth` + `PyJWT` no backend (`backend/app/security.py`).
  - **Roteamento Vercel:** Rewrites em `vercel.json` (`/api/(.*)` -> `/api/index.py`, demais rotas -> `/index.html`) e cron `/api/cron/sync`.
  - **Sync & Banco:** Manter compatibilidade entre `api/index.py`, `backend/app/database.py` e `backend/app/sync.py` (SQLite local vs PostgreSQL em produção).
- **Documentação:**
  - `README.md` estruturado como vitrine técnica (arquitetura, modelagem relacional PostgreSQL, deploy e setup local).
  - `docs/ENTREVISTA_EXPLICACAO.md` com dossiê técnico completo (pitch 90s, arquitetura resiliente, diagramas Mermaid, Neon vs. SQLite e Q&A de entrevista).
- **Resiliência (2026-12-18):** Back-end com pool serverless, `run_with_db_retry`, índices em `partidas` e `GET /health`; Front-end com SWR em `localStorage` (`savedAt`), `AbortController` com timeout/retry, OAuth resiliente e `Cache-Control` em `vercel.json`.
- **Higiene:** Repositório enxuto após remoção de skills arquivadas, `frontend/README.md`, componentes UI não referenciados e assets padrão do Vite (`tsc --noEmit` e `compileall` validados).

- **PWA Icons (2026-12-16):** Ícones full-bleed (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `favicon.svg`) atualizados preservando `cruz-de-malta.png`, com `purpose: "any maskable"` e cache-busting `?v=2` em `index.html` e `manifest.json`.
