# Sistema Integrado de Gestão — Grupo M&T

Plataforma de gestão operacional multi-empresa para o Grupo M&T, que reúne quatro sociedades a operar em construção civil, manutenção e prestação de serviços em Moçambique:

- M&T Empreendimentos, Lda
- M&T Serviços, Lda
- Maguta Construções, Lda
- Mbeteti Construções, Lda

As quatro partilham direcção, pessoal, equipamento e frota, mas cada uma mantém personalidade jurídica, NUIT, folha salarial e contabilidade próprias. O sistema existe para resolver essa tensão: operação de grupo, informação hoje fragmentada por empresa e dispersa por folhas de cálculo individuais.

## Fonte de verdade funcional

`Mapa Funcional Sistema Grupo MT.pdf` (ST-MAP-2026-MT-001 v1.0) é a especificação autoritativa — 25 secções cobrindo arquitectura multi-empresa, obra, orçamento, medição, materiais, pessoas, frota, concursos, motores de decisão, catálogo de alertas e matriz de permissões.

Documentos de execução:

- [API-IMPLEMENTATION-PLAN.md](API-IMPLEMENTATION-PLAN.md) — plano faseado da API (A0–A7)
- [MT-MIGRATION-PLAN.md](MT-MIGRATION-PLAN.md) — plano de programa, governação e risco
- [PROJECT_MAP.md](PROJECT_MAP.md) — onde vive cada rota, módulo e tabela

## Princípios de desenho

- **Fonte única de verdade** — nada operacional vive apenas num ficheiro pessoal.
- **A obra é o centro de custo** — toda a despesa é imputável a projecto, edifício e fase.
- **O grupo vê tudo, a empresa vê o seu** — consolidação sem misturar contabilidades.
- **O planeado governa o executado** — requisições e compras confrontadas com o orçamentado e com o aprovado pela fiscalização.
- **Rastreabilidade por defeito** — cada estado, aprovação e valor fica com autor, data e hora.
- **O sistema avisa, não espera** — desvios e prazos geram alerta antes de virarem problema.

## Arquitectura

Monorepo com duas partes:

- `api/` — NestJS 11 + Prisma 7 + PostgreSQL. Regras de negócio, autenticação e endpoints.
- `web/` — Next.js 16 + React 19. Camada de interação.

Isolamento multi-empresa: instância única com segregação lógica. Todo o registo operacional carrega `companyId`, resolvido no servidor a partir da empresa activa da sessão — nunca aceite do cliente.

## Estado actual

Fundação multi-empresa (`Group`, `Company`, `BankAccount`, `CompanyMembership`, contexto de empresa na sessão) e gestão de utilizadores. O domínio Greenbush anterior foi removido na fase A0.

Próximo: fase A1 — matriz de 16 papéis, âmbito, limite de aprovação e isolamento aplicado a todas as rotas.

## Como correr localmente

### Pré-requisitos

- Node.js 20.9+ (ver `.nvmrc` — 22)
- pnpm 11.9.0
- Docker e Docker Compose (para PostgreSQL e Redis)

### Infraestrutura local

```bash
docker compose -f compose.dev.yml up -d
```

### API

```bash
cd api
pnpm install
pnpm prisma:generate
pnpm prisma:migrate
pnpm db:seed
pnpm start:dev
```

Cria o super admin a partir de `SEED_SUPER_ADMIN_EMAIL` / `SEED_SUPER_ADMIN_PASSWORD`.

### Web

```bash
cd web
pnpm install
pnpm dev
```

### Validações

```bash
cd api && pnpm exec tsc --noEmit && pnpm run build && pnpm test && pnpm run test:e2e
```

```bash
cd web && pnpm exec tsc --noEmit && pnpm run build
```
