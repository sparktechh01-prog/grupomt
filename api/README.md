# API — Grupo M&T

Backend do Sistema Integrado de Gestão do Grupo M&T. Ver [README.MD](../README.MD) na raiz do
repositório para o contexto do produto e [API-IMPLEMENTATION-PLAN.md](../API-IMPLEMENTATION-PLAN.md)
para o plano faseado.

## Arquitectura técnica

- NestJS 11 + TypeScript, Express
- Prisma 7 + PostgreSQL
- Better Auth (sessão, RBAC via Papel/Permissao/AtribuicaoAcesso)
- Zod para validação de configuração de arranque
- Jest para testes unitários e e2e

## Rotas

Prefixo global `/api` com versionamento URI (`/api/v1/...`). Duas excepções, contratos externos
fixos que não levam prefixo nem versão:

- `GET /` — resposta de boas-vindas, usada pelo `HEALTHCHECK` do `Dockerfile`
- `GET /api/health/so` — contrato de observabilidade Sparktech, protegido por Bearer
  `SERVICE_ACCESS_TOKEN`

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3000/api/health/so
```

Todas as restantes rotas (`companies`, `notifications`, `users`, ...) vivem sob `/api/v1/`, por
exemplo `GET /api/v1/users/me`.

## Como correr

```bash
cd api
pnpm install
pnpm prisma:generate
pnpm prisma:migrate
pnpm db:seed
pnpm start:dev
```

`pnpm db:seed` semeia o catálogo de 16 papéis e a matriz de permissões (Mapa Funcional §3.3/§23) e
cria o super admin a partir de `SEED_SUPER_ADMIN_EMAIL`/`SEED_SUPER_ADMIN_PASSWORD`.

Para dados de desenvolvimento mais próximos do real — o Grupo M&T, as quatro empresas, um
utilizador por papel-chave da matriz e um projecto de demonstração —, use `SEED_MODE=dev`:

```bash
SEED_MODE=dev pnpm db:seed
```

Idempotente e recusa-se a correr se `NODE_ENV=production` (ver `seeds/seed-demo.ts`). Password
comum a todos os utilizadores de demonstração: `SEED_DEMO_PASSWORD` (por omissão `Demo123!`).

## Variáveis de ambiente

- `PORT`
- `WEB_ORIGIN`
- `DATABASE_URL`
- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`
- `SERVICE_ACCESS_TOKEN` — protege `/api/health/so`
- `SERVICE_NAME`, `SERVICE_ENVIRONMENT`, `SERVICE_STACK`, `SERVICE_DEPLOYMENT_SERVER`,
  `SERVICE_PROJECT` — metadados do payload de health
- `ENABLE_SWAGGER` — expõe `/docs` fora de produção (ver `main.ts`)

Ver `.env.example` para a lista completa.

## Testes

```bash
pnpm exec tsc --noEmit
pnpm test
pnpm run test:e2e
pnpm run build
```
