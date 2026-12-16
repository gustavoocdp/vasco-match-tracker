# Guia de Estudo e Defesa Técnica — VasCheckin (`vasco-match-tracker`)

## 1. Pitch de 90 Segundos
> "O **VasCheckin** é uma aplicação full-stack para rastreamento de presença e estatísticas em eventos esportivos (partidas do Vasco). O usuário faz login com Google OAuth, visualiza partidas sincronizadas automaticamente e registra seu check-in com setor, nota e observações, alimentando estatísticas pessoais em tempo real.
>
> No frontend, usei **React 19, TypeScript, Vite e Tailwind CSS v4** para uma interface responsiva e rápida. No backend, construí uma API REST com **FastAPI e SQLAlchemy 2**, autenticada via **JWT** emitido após validação do token do Google (`google-auth`). Para persistência, uso **SQLite** em desenvolvimento local e **PostgreSQL serverless (Neon)** em produção, com sincronização agendada via cron job na **Vercel** (`/api/cron/sync`)."

---

## 2. Trade-off: PostgreSQL Serverless (Neon) vs. SQLite Local
- **SQLite local (`vasco.db`):** zero configuração, arquivo único, ideal para desenvolvimento rápido e testes offline sem depender de rede. Limitação: não escala para ambientes serverless stateless (como Vercel Functions), onde o sistema de arquivos é efêmero e não há compartilhamento de escrita entre instâncias.
- **PostgreSQL Serverless (Neon) em produção:** banco relacional gerenciado com suporte a conexões via `psycopg`, persistência durável fora da função serverless e escalabilidade sob demanda (scale-to-zero).
- **Como o projeto lida com ambos:** `backend/app/database.py` lê `DATABASE_URL` do ambiente; se ausente, faz fallback para SQLite local, mantendo o mesmo código ORM em SQLAlchemy 2.

---

## 3. Modelagem de Chaves e Consultas de Agregação
- **Entidades principais:**
  - `users`: `id` (PK), `email` (unique), `google_id`, dados de perfil.
  - `matches`: `id` (PK), identificadores externos da partida, data, adversário, placar, estádio.
  - `checkins`: `id` (PK), `user_id` (FK -> `users.id`), `match_id` (FK -> `matches.id`), setor, avaliação e timestamp.
- **Integridade:** chaves estrangeiras garantem que um check-in pertença sempre a um usuário e a uma partida válidos, evitando registros órfãos.
- **Agregações:** estatísticas do usuário (total de jogos, aproveitamento, estádios/setores mais frequentados) são calculadas via consultas SQL agregadas (`COUNT`, `GROUP BY`, joins entre `checkins` e `matches`) filtradas pelo `user_id` extraído do JWT, evitando carregar todo o histórico em memória.

---

## 4. Separação Frontend / API
- **Frontend (`frontend/`):** SPA estática em React + Vite, responsável apenas por UI, estado de sessão (JWT) e chamadas HTTP tipadas para `/api/*`.
- **Backend (`backend/` + `api/index.py`):** expõe endpoints REST stateless, valida tokens Google/JWT em `backend/app/security.py`, executa regras de negócio e acessa o banco.
- **Vantagens:** desacoplamento claro de responsabilidades, facilidade para trocar o provedor de hospedagem (ex.: Vercel + Render ou Vercel full-stack via `vercel.json`) e segurança — credenciais (`DATABASE_URL`, `JWT_SECRET`, chaves OAuth) ficam isoladas no servidor.
