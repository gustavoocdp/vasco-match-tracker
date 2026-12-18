# NEXT_TASK — vasco-match-tracker

> **Regra para o Executor (Antigravity):** Ao concluir e validar a `Tarefa Ativa` abaixo, redefina esta seção para `_Nenhuma tarefa ativa no momento._` e mova o resumo para `Última Tarefa` sem acumular histórico longo.

## Tarefa Ativa
_Atualizado em 2026-12-18 01:57_

@engineer
Leia `.agent/rules/project-context.md` antes de iniciar.
Localize a PRIMEIRA fase marcada com `[ ]`, assuma a skill indicada no título dessa fase (`@engineer` ou `@data-cache`), execute APENAS aquela fase, aplique as alterações diretamente nos arquivos sem repetir blocos longos de código no chat, marque `[x]` naquela fase dentro deste arquivo e PARE imediatamente.

### Diagnóstico da Auditoria (Gargalos Reais Encontrados)
- **Back-end / Neon Serverless (`backend/app/database.py`, `backend/app/main.py`, `backend/app/models.py`):** `database.py` já usa `pool_pre_ping=True` e `pool_recycle=300`, mas falta `connect_timeout`, `pool_size`/`max_overflow` ajustados para serverless e *retry* com *backoff* curto para *cold start* do Neon. `main.py` não possui `/health` leve validando o banco (`SELECT 1`), e `models.py` não possui índices em `fui`, `status_jogo`, `estadio` e `competicao`.
- **Front-end / Rede Instável (`frontend/src/App.tsx`, `vercel.json`):** `App.tsx` bloqueia a renderização inicial aguardando `/partidas` e `/estatisticas` sem cache local SWR (`savedAt`), não usa `AbortController` com timeout explícito nem *retry* idempotente em `GET`, e `vercel.json` não define headers de cache para assets/rotas.
- **Contratos & Documentação (`backend/app/schemas.py`, `docs/ENTREVISTA_EXPLICACAO.md`):** Alinhar tipos entre Pydantic e TypeScript, garantir que falhas de rede não desloguem o admin (apenas `401`/`403`) e atualizar `docs/ENTREVISTA_EXPLICACAO.md` com a arquitetura resiliente e diagramas Mermaid válidos.

- [x] **Fase 1 — Hardening do Back-end FastAPI + Neon PostgreSQL** (`@engineer` / `Hydrogen Low`)
  Em `backend/app/database.py`, configure `connect_timeout` e parâmetros de pool adequados para serverless, além de um helper de *retry* com *backoff* curto para absorver *cold start* do Neon sem retornar erro 500. Em `backend/app/models.py` (e `ensure_schema_columns` se aplicável), adicione índices nas colunas mais filtradas (`fui`, `status_jogo`, `estadio`, `competicao`). Em `backend/app/main.py`, adicione um endpoint `GET /health` leve que valide a conexão com o banco (`SELECT 1`) e retorne status HTTP adequado. Valide com `python -m compileall backend/app`.

- [x] **Fase 2 — Estratégia SWR, Timeouts e Resiliência OAuth no Front-end** (`@data-cache` / `Hydrogen Low`)
  Em `frontend/src/App.tsx`, implemente camada de cache local (`localStorage`) com carimbo de frescor (`savedAt`) para `/partidas` e `/estatisticas`, renderizando instantaneamente os dados em cache enquanto revalida em background (Stale-While-Revalidate). Adicione `AbortController` com timeout explícito e *retry* idempotente em requisições `GET`. Garanta que `verify_admin_session` não limpe o token em falhas de rede transitórias (apenas em `401`/`403`). Revise `vercel.json` para incluir headers de cache adequados para assets estáticos. Valide com `npm run build` ou `npx tsc --noEmit` em `frontend/`.

- [x] **Fase 3 — Dossiê Técnico (`docs/ENTREVISTA_EXPLICACAO.md`) e Atualização do Contexto** (`@engineer` / `Hydrogen Low`)
  Atualize `docs/ENTREVISTA_EXPLICACAO.md` documentando a arquitetura completa, modelagem relacional, trade-offs do PostgreSQL serverless (Neon), estratégia SWR offline-first para estádio, diagramas Mermaid válidos e Q&A técnico de entrevista. Atualize `.agent/rules/project-context.md` de forma cirúrgica (3 a 5 linhas) registrando o hardening de banco/SWR.

- [x] **Fase Final — Resumo deste NEXT_TASK** (`@engineer` / `Hydrogen Low`)
  Leia **apenas** este arquivo `NEXT_TASK.md` (sem ler código-fonte, sem rodar `git diff` e sem criar arquivos novos). Escreva no chat um resumo curto em bullet points do que foi feito nas fases `[x]` deste arquivo e do que está pronto, marque `[x]` nesta fase e PARE.

## Última Tarefa
_Nenhum registro anterior._

## Rascunhos / Logs
### [2026-12-18 01:57]
_Atualizado em 2026-12-15 16:55_

@engineer
Leia `.agent/rules/project-context.md` (se existir; se não existir, crie uma versão mínima objetiva descrevendo este projeto, sua stack e seu propósito real).
Localize a PRIMEIRA fase marcada com `[ ]`, assuma a skill indicada no título dessa fase (`@planner`, `@data-cache`, `@engineer` ou `@ui-ux`), execute APENAS aquela fase, aplique as alterações diretamente nos arquivos sem repetir blocos longos de código no chat, marque `[x]` naquela fase dentro deste arquivo e PARE imediatamente.

- [x] **Fase 1 — Auditoria do Que Não É Necessário no Projeto** (`@engineer` / `Hydrogen Low`)
  Faça uma varredura objetiva neste projeto para listar o que sobra ou não é utilizado de verdade: (a) skills, regras, exemplos ou configurações de agente/MCP irrelevantes para este projeto; (b) abstrações globais, filas/camadas genéricas ou módulos/funções sem referência real no código; e (c) dependências, scripts mortos ou arquivos temporários/residuais. Registre os achados de forma concisa sem apagar nada ainda que tenha risco de uso dinâmico.

- [x] **Fase 2 — Limpeza Segura do Que Não Agrega** (`@engineer` / `Hydrogen Low`)
  Remova apenas os itens confirmados como desnecessários ou não utilizados na Fase 1 (preservando tudo que seja essencial para o funcionamento atual, testes, build ou deploy). Garanta que nenhum import quebre e que o projeto continue coerente e enxuto.

- [x] **Fase 3 — Verificação Rápida e Atualização Cirúrgica do Contexto** (`@engineer` / `Hydrogen Low`)
  Rode checagens leves aplicáveis ao projeto (lint/verificação de sintaxe/imports/testes rápidos disponíveis) para confirmar que nada quebrou após a limpeza. Atualize `.agent/rules/project-context.md` de forma cirúrgica (no máximo 3 a 5 linhas alteradas/substituídas) refletindo o estado limpo e enxuto do projeto.

- [x] **Fase Final — Resumo deste NEXT_TASK** (`@engineer` / `Hydrogen Low`)
  Leia **apenas** este arquivo `NEXT_TASK.md` (sem ler código-fonte, sem rodar `git diff` e sem criar arquivos novos). Escreva no chat um resumo curto em bullet points do que foi feito nas fases `[x]` deste arquivo e do que está pronto, marque `[x]` nesta fase e PARE.

### [2026-12-15 16:55]
_Atualizado em 2026-12-15 16:53_

Execute a Tarefa Ativa em .agent/NEXT_TASK.md

### [2026-12-15 16:53]
_Atualizado em 2026-12-15 16:42_

@engineer
Leia `.agent/rules/project-context.md` (se existir; se não existir, crie uma versão mínima objetiva descrevendo o `VasCheckin` / `vasco-match-tracker` e sua stack).
Localize a PRIMEIRA fase marcada com `[ ]`, assuma a skill indicada no título dessa fase (`@planner`, `@data-cache`, `@engineer` ou `@ui-ux`), execute APENAS aquela fase, aplique as alterações diretamente nos arquivos sem repetir blocos longos de código no chat, marque `[x]` naquela fase dentro deste arquivo e PARE imediatamente.

- [x] **Fase 1 — Auditoria de Segurança e `.env.example`** (`@engineer` / `Hydrogen Low`)
  Revise o `.gitignore` do `vasco-match-tracker` para garantir que `.env`, strings de conexão do Neon PostgreSQL, chaves/tokens, `node_modules` e `.venv` estejam ignorados. Crie ou atualize `.env.example` apenas com os nomes das variáveis necessárias (`DATABASE_URL`, URLs de frontend/backend, etc.) sem valores reais.

- [x] **Fase 2 — `README.md` Vitrine (Modelagem Relacional PostgreSQL e Arquitetura Full-Stack)** (`@engineer` / `Hydrogen Low`)
  Estruture o `README.md` com foco técnico claro: visão geral da aplicação como rastreador de presença e estatísticas de eventos, diagrama de arquitetura (React/Vite + FastAPI + Neon PostgreSQL), modelagem relacional das entidades principais, decisões de deploy (Vercel + Render) e instruções de setup local.

- [x] **Fase 3 — Guia de Estudo e Explicação em Entrevista + Atualização do Contexto** (`@engineer` / `Hydrogen Low`)
  Crie `docs/ENTREVISTA_EXPLICACAO.md` com um roteiro curto de estudo e defesa técnica para entrevistas (explicação em 90 segundos, trade-off PostgreSQL serverless vs. SQLite local, modelagem de chaves/consultas de agregação e separação frontend/API). Atualize `.agent/rules/project-context.md` de forma cirúrgica (3 a 5 linhas) registrando o `README` vitrine e o guia de entrevista.

- [x] **Fase Final — Resumo deste NEXT_TASK** (`@engineer` / `Hydrogen Low`)
  Leia **apenas** este arquivo `NEXT_TASK.md` (sem ler código-fonte, sem rodar `git diff` e sem criar arquivos novos). Escreva no chat um resumo curto em bullet points do que foi feito nas fases `[x]` deste arquivo e do que está pronto, marque `[x]` nesta fase e PARE.
