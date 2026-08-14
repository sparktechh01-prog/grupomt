# API Implementation Plan — Sistema Integrado de Gestão Grupo M&T

| Field | Value |
|---|---|
| Version | 1.1 |
| Date | 2026-08-13 |
| Scope | The `/api` surface (NestJS). Web/Next.js noted only where it constrains the contract or blocks a gate. |
| Companion document | `MT-MIGRATION-PLAN.md` v0.6 — programme phasing, governance, risk. **Not replaced**; this decomposes its Phases 2–6 into an executable API workstream. |
| Authoritative functional source | `Mapa Funcional Sistema Grupo MT.pdf`, ST-MAP-2026-MT-001 v1.0 (41 pp., §01–§25) |
| Baseline measured | 2026-08-13, against the **working tree** (190+ uncommitted changes). See §1.2 — this differs materially from `HEAD`. |

---

## 0. Executive summary

The Greenbush amputation has been carried out in the working tree: 10 event-domain modules
(~6,500 LOC) and 65 Prisma models are gone, `app.module.ts` is down to 8 imports, and a
`20260813220000_remove_greenbush_domain_models` migration exists. `pnpm build`, unit (22/22) and e2e
(3/3) are green.

Three things are not finished, and one of them is red in CI right now:

1. **`seeds/seed-complete.ts` (903 lines) was not removed.** It references 60+ deleted models and
   produces **168 type errors**. `pnpm build` hides this — `tsconfig.build.json` scopes to `src/**/*` —
   but the CI `Typecheck` step runs bare `pnpm exec tsc --noEmit` and will fail.
2. **`pnpm db:seed` cannot run against a fresh database.** `prisma/seed.ts` calls `seedComplete()`
   unconditionally. It also carries a pre-existing bug: both branches of the `SEED_MODE` conditional
   call `seedComplete`, and the imported `seedAdmin` is never invoked — so `SEED_MODE=admin` silently
   runs the full Greenbush seed.
3. **The web frontend is disconnected.** 21 admin route folders remain, calling ~25 endpoints that no
   longer exist (`/api/leads`, `/api/proposals`, `/api/projects`, `/api/portal/*`, …).

`PROJECT_MAP.md` and `README.MD` are also stale — the latter still describes an event-production
company in Maputo.

Beyond finishing that, the substantive gap is the **access spine**. `MT-MIGRATION-PLAN.md` marks Phase 2
"in progress", but what shipped is a 2-value membership enum against a specification requiring a
**16-role matrix with per-assignment scope, approval limits and temporal validity** (§3.2, §23). No
operational table carries `companyId`; `CompanyContextGuard` is applied to zero routes. That must be
completed before domain endpoints exist — retrofitting scope onto live construction data is the
expensive path.

**Sequence:** finish A0 → access spine (A1) → obra core (A2) → measurement/treasury (A3) →
materials/procurement (A4) → people (A5) → fleet/subcontractors (A6) → tenders/consolidation (A7).

---

## 1. Baseline

### 1.1 Stack — verified, not assumed

| Layer | Actual | Evidence |
|---|---|---|
| Runtime | Node `>=20.9.0`, `.nvmrc` = 22, pnpm 11.9.0 pinned | `api/package.json` |
| Framework | NestJS 11, Express platform | `api/package.json` |
| ORM / DB | Prisma **7.8.0**, `prisma-client` generator (cjs, output `src/generated/prisma`), PostgreSQL, `@prisma/adapter-pg` | `api/prisma/schema.prisma:1-9` |
| Auth | Better Auth ^1.6.23 via `@thallesp/nestjs-better-auth` ^2.7.0; session cookie, `trust proxy`, admin plugin | `api/src/auth/`, `main.ts:31` |
| Queues | BullMQ ^5.79 + ioredis — **dependency present, nothing implemented** | `api/package.json` |
| Validation | `class-validator`/`class-transformer`; global `ValidationPipe({ whitelist, forbidNonWhitelisted, transform })`; `zod` also present | `main.ts:55-61` |
| Docs | `@nestjs/swagger`, gated to `ENABLE_SWAGGER=true && NODE_ENV!=='production'` | `main.ts:16` |
| Security | `helmet`, global `ThrottlerGuard` (120/60 s), CORS credentials + `WEB_ORIGIN` allowlist | `main.ts`, `app.module.ts` |
| Storage | `BlobStorageService` (Vercel Blob or local disk), shared `UPLOAD_OPTIONS` — size cap, `files:1`, MIME allowlist | `api/src/common/` |
| Observability | `RequestIdMiddleware` → `x-request-id`, surfaced in `LoggingInterceptor` and `AllExceptionsFilter` (returned as `requestId`) | `api/src/common/` |
| CI | `.github/workflows/ci.yml` — lint → **typecheck** → unit → e2e → build → audit; plus a docker job. Inert (no remote). | `.github/workflows/ci.yml` |
| VCS | git, `master`, 6 commits, **190+ uncommitted changes** | `git status` |

### 1.2 Working-tree state — measured

| Check | Result |
|---|---|
| `nest build` | ✅ exit 0 |
| Unit tests | ✅ 22/22, 5 suites |
| E2E tests | ✅ 3/3 |
| `tsc --noEmit` (what CI runs) | ❌ **168 errors, all in `seeds/seed-complete.ts`** |
| `pnpm db:seed` | ❌ would crash — `seedComplete` references deleted models |
| Prisma client | Regenerated during this analysis; now consistent with the schema (10 models) |
| Modules remaining in `src/` | `app`, `audit`, `auth`, `common`, `companies`, `config`, `db`, `generated`, `health`, `mailer`, `notifications`, `prisma`, `users` |
| Web admin routes orphaned | 21 folders, ~25 dead endpoint calls |

> The gap between `pnpm build` (green) and `tsc --noEmit` (red) is structural:
> `tsconfig.build.json` sets `include: ["src/**/*"]`, so `seeds/` and `prisma/` are invisible to the
> build but visible to CI's typecheck. Worth knowing generally — it will mask other seed/script rot.

### 1.3 Existing conventions to preserve

- **Route prefix:** controllers declare `@Controller('api/...')` literally; there is **no**
  `setGlobalPrefix()`. Versioning must account for this (§3.5).
- **Guard pattern:** opt-in metadata guards registered globally as no-ops —
  `@RequireCompanyContext()`/`CompanyContextGuard`, exposing `request.companyContext` and
  `@ActiveCompany()`. **Follow this for new guards**; it is established, tested, and avoids
  opt-out-by-forgetting on non-domain routes.
- **Errors:** unified via `AllExceptionsFilter`, including `requestId`.
- **Audit:** `AuditLog` with `oldValues`/`newValues` JSON via `AuditService`.

### 1.4 Inputs still unresolved

Carried from `MT-MIGRATION-PLAN.md` §12/§13; listed only where they change API design.

| Ref | Unknown | API impact |
|---|---|---|
| `D0-02` | Company legal/fiscal master, document-series rules | Fiscal numbering and tax handling cannot be finalised |
| `D0-04` | Tenancy ADR — RLS at go-live? | App-only vs app+RLS scope; changes integration-test design |
| `D0-05`/`D0-09` | Greenbush data disposition, retention, lawful basis | Gates the **database** side of A0; the code side is done |
| `D0-06` | Hosting, CI, secrets, staging | Blocks A1 exit — isolation must be proven off a dev machine |
| `D0-07` | Accounting/payroll/banking/biometric integrations | §16.5 payroll and §17.1 biometrics may be adapters, not owned |
| `D0-01`/`D0-03` | Pilot company/project, signed calculation examples | Blocks A2/A3 acceptance — no oracle to test formulas against |

**Team skills, SLA and timeline were not supplied and are not inferable.** §4 estimates assume the
companion plan's team shape and should be re-based once staffing is confirmed.

---

## 2. Artifact disposition

### 2.1 Removed — event-domain, no MT counterpart *(done in working tree)*

| Module | LOC | Reason | MT replacement |
|---|---:|---|---|
| `leads/` | 721 | Event enquiry pipeline (`LeadSource`, `LeadTemperature`) | §19 `concurso` — structurally different |
| `proposals/` | 1491 | Event proposal, independent technical/financial sections + PDF | §19.3 `proposta` + requirement checklist |
| `client-portal/` | 798 | Client dynamic forms, responses, invoice refs | None. Fiscalização is a scoped **Consulta** role (§23), not a portal |
| `catalog/` | 646 | Event equipment, bundles, `EquipmentAllocation` | §24 `material` — composition ratios, not bundles |
| `tasks/` | 1008 | Checklists, photo proofs, templates by event category | Partially → §14 `fase_subempreitada`; no general task engine in spec |
| `clients/` | 666 | CRM: tags, communication log, future briefings | §5.1 `dono_obra`/`financiador`/`fiscalizacao` + §11.1 `fornecedor` |
| `analytics/` | 469 | Event dashboards | §04 dashboards — different indicators entirely |
| `financial/` | 441 | Per-project financial entries | §06 orçamento, §08 tesouraria, §20 despesas — three modules |
| `access-control/` | 298 | `UserPermission` × section × VIEW/EDIT | §23 matrix: 16 roles × 20 modules × **C/R/A/T** + scope + limit + validity |
| `auth/scope.service.ts` | — | Scoped by `Project.supervisorId`, a column that no longer exists | `AtribuicaoAcesso.ambito` (§3.2) |

**~6,538 LOC removed.**

### 2.2 To replace — right concept, wrong model *(deleted; rebuild in later phases)*

| Module | LOC | Why rebuilding beats adapting | Phase |
|---|---:|---|---|
| `projects/` | 1072 | Name collision only. MT needs a 6-level WBS, contract/prazo/consignação/prorrogações, 5-state machine. Nothing structural survives. | A2 |
| `staff/` + attendance | 1226 | No `vinculo_laboral`, so the group's central decision — *colaborador is group-level, employment is company-level* (§2.4/§16.2) — is unrepresentable. Attendance lacks `projecto_id`, GPS perimeter, `custo_imputado`. | A5 |
| `settings/` | 587 | `CompanySettings` is a **single-entity** global config; multi-company needs per-company settings and document series. Contradicts §2.3. | A1 |
| `suppliers/` | 480 | Closest fit. Still missing group-unique NUIT, `partilhado_grupo`, compliance-doc validity, `historico_precos`, computed `prazo_medio_entrega`. | A4 |

**~3,365 LOC to rebuild.**

### 2.3 Kept

`auth/` (less `scope.service.ts`) · `audit/` (extend per §24.2) · `notifications/` (becomes the §22 alert
channel) · `users/` (identity survives; role model changes) · `companies/` (MT-native) · `health/` ·
`mailer/` · `common/` · `prisma.service.ts`.

> **`users/` (1,224 LOC)** is larger than it looks because of Better Auth admin-plugin handling, and
> carries most of the 191-error `no-unsafe-*` eslint backlog (`MT-MIGRATION-PLAN.md` residual #4).
> Budget the type-hardening pass here rather than as a separate chore.

### 2.4 Not yet removed — the remaining A0 work

| Artifact | Size | Problem |
|---|---:|---|
| `seeds/seed-complete.ts` | 903 | References 60+ deleted models → 168 type errors → CI red |
| `prisma/seed.ts` | 33 | Calls `seedComplete` in both `SEED_MODE` branches; `seedAdmin` imported, never called |
| `web/src/app/(dashboard)/admin/*` | 21 folders | Orders, proposals, tasks, clients, equipment, calendar, finance… all call deleted endpoints |
| `PROJECT_MAP.md` | 104 | Documents ~40 removed tables and 20+ routes as current |
| `README.MD` | 140 | Describes "Greenbush Event Production", an events company |

---

## 3. Target API architecture

### 3.1 Request pipeline

```mermaid
flowchart TD
    R[Request] --> MW[RequestIdMiddleware<br/>x-request-id]
    MW --> TH[ThrottlerGuard<br/>global 120/60s]
    TH --> AU[Better Auth session]
    AU --> CC["CompanyContextGuard<br/>@RequireCompanyContext()"]
    CC --> PG["PermissionGuard<br/>@RequirePermission(modulo, nivel)"]
    PG --> SG["ScopeGuard<br/>projecto / armazem / direccao"]
    SG --> LG["ApprovalLimitGuard<br/>@RequireApprovalLimit()"]
    LG --> SD["SoDGuard<br/>requester != approver"]
    SD --> VP[ValidationPipe<br/>whitelist + transform]
    VP --> CTRL[Controller]
    CTRL --> SVC["Service<br/>+ ScopedPrisma(companyId)"]
    SVC --> DB[(PostgreSQL)]
    SVC --> AUD[AuditService]
    SVC --> EV[Domain events → BullMQ]
    EV --> ENG["Decision engines §21<br/>→ Alerts §22"]
```

Each guard is opt-in by decorator, registered globally as a no-op — matching the existing
`CompanyContextGuard` pattern.

### 3.2 Non-negotiable rules

Derived directly from the specification; enforce in review.

1. **`companyId` is never accepted from a client.** Read from `Session.activeCompanyId` by
   `CompanyContextGuard`, injected server-side. A DTO containing `companyId` is a defect. *(§2.3.1–2)*
2. **Group level is read-only.** No `POST`/`PATCH`/`DELETE` under `/api/v1/group/*`. *(§2.3.3)*
3. **No hard deletes on financial or stock records.** Cancellation = state + correction document.
   `DELETE` is for drafts and true master-data mistakes only. *(§24.2.2)*
4. **Money `Decimal(19,4)`, quantities `Decimal(18,3)`** — stored at 4/3 dp, shown at 2/3. Never
   `Float`. Serialise as string in JSON. *(§24.2.4–5)*
5. **Every operational entity carries** `empresaId`, `criadoPor`, `criadoEm`, `actualizadoPor`,
   `actualizadoEm`. *(§24.2.1 — currently satisfied by* ***zero*** *tables, including the new ones.)*
6. **Every state transition writes an audit entry** — old value, new value, actor, timestamp. *(§24.2.3)*
7. **Segregation of duties** — the same user may not raise and approve the same document, unless
   Direcção Geral records a justified waiver. *(§3.3)*
8. **Attachments outside the database**, with reference, checksum and version. *(§24.2.6)*

### 3.3 Company scoping — enforcement, not discipline

Per-service `where: { companyId }` is one forgotten clause away from a cross-company leak, and §2.3 is
the most important rule in the specification.

- A **`ScopedPrismaService`** — request-scoped, resolving `companyId` from `request.companyContext` and
  applying it via Prisma `$extends` query middleware on every company-owned model.
- Services receive the scoped client. The unscoped `PrismaService` stays available but requires an
  explicit `@GroupReadOnly()` / `@Unscoped()` marker — greppable in review.
- Negative integration tests (§7.2) assert the guarantee independently of service code.

RLS stays the hardening gate from `MT-MIGRATION-PLAN.md` §3.2 — defence in depth, **not** a substitute
for this layer. Mandatory at go-live or not is `D0-04`.

### 3.4 RBAC model (§3.2 + §23)

Replaces the `UserRole` enum and the deleted `UserPermission` table:

```
Papel (16 seeded, group-level, reusable)
  └── Permissao (modulo × nivel: C | R | A | T)

AtribuicaoAcesso (utilizador × empresa × papel)
  ├── ambitoTipo       EMPRESA | PROJECTOS | ARMAZENS | DIRECCAO
  ├── ambitoIds        string[]            -- when not whole-company
  ├── limiteAprovacao  Decimal(19,4)       -- MZN; 0 = no approval power
  ├── validoDe/Ate                         -- temporary access: auditors, cover
  └── concedidoPor                         -- audit
```

One assignment per company the user can access; multiple roles per company permitted (§3.2). The 16
roles and the 20-module × 14-role matrix are seeded from §23 as **data**, not code, so the group can
adjust without a deploy.

### 3.5 Versioning

Controllers hardcode `api/...` with no global prefix and no version. Backward compatibility is an
explicit requirement, so introduce URI versioning now, while the only consumer is in-repo:

```ts
app.setGlobalPrefix('api');
app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
// @Controller({ path: 'projectos', version: '1' })  ->  /api/v1/projectos
```

No Greenbush path is repurposed to mean something new — the companion plan §6 forbids it, and the
routes are already gone.

### 3.6 Cross-cutting contracts

**Pagination** — cursor for large collections (stock movements, attendance, audit), `page`/`pageSize`
for bounded ones:

```json
{ "data": [], "meta": { "total": 0, "cursor": null, "hasMore": false } }
```

**Errors** — extend `AllExceptionsFilter` with a machine-readable domain code so the web client can act
on business rules instead of parsing strings:

```json
{
  "statusCode": 422,
  "code": "REQUISICAO_EXCESSO_PLANEADO",
  "message": "Quantidade pedida excede o saldo disponível do nó orçamental.",
  "details": { "materialId": "...", "pedida": "50.000", "saldoDisponivel": "22.570" },
  "requestId": "..."
}
```

Reserve a code for every rule that blocks an operation — `BAM_REPROVADO_COMPRA_BLOQUEADA`,
`AUTO_EXCEDE_QUANTIDADE_CONTRATADA`, `PAGAMENTO_EXCEDE_ORDEM_COMPRA`, `SOD_MESMO_UTILIZADOR`,
`CONCURSO_REQUISITOS_EM_FALTA`.

**Idempotency** — approvals, state transitions, payments and receipts accept `Idempotency-Key`.
Duplicate-payment prevention (§11.2, alert A21) is a stated requirement; retries must not defeat it.

**Concurrency** — `If-Match`/`version` optimistic locking on multi-approver documents (requisição, auto,
BAM) so two approvers cannot race a transition.

---

## 4. Phased plan

Person-days are **backend + QA only**, at the companion plan's §10 team shape (2.0 FTE backend, 1.0 QA,
0.5 data, 0.7 architect). Ranges reflect §1.4.

### Phase A0 — Finish the amputation ✅ `CONCLUÍDA` (2026-08-13)

| ID | Task | Status |
|---|---|---|
| A0-01 | Delete Greenbush modules, update `app.module.ts` | ✅ |
| A0-02 | Remove `scope.service.ts`/`scope.module.ts` | ✅ |
| A0-03 | Drop 65 models from schema + drop migration | ✅ |
| A0-04 | Regenerate Prisma client | ✅ |
| A0-05 | Delete `seeds/seed-complete.ts`; rewrite `prisma/seed.ts` | ✅ |
| A0-06 | Remove orphaned web routes, lib clients and components | ✅ |
| A0-07 | Rewrite `PROJECT_MAP.md` and `README.MD` for M&T | ✅ |
| A0-08 | Retire the `UserRole` enum placeholder | ⏭️ **adiada para A1** — ver nota |
| A0-09 | Fix `SERVICE_ACCES_TOKEN` typo in `api/.env` | ✅ |
| A0-10 | Commit atomically | ✅ |

> **A0-08 adiada, com justificação.** `UserRole` está ligado ao plugin admin do
> Better Auth (`auth.config.ts` `defaultRole`, `admin-permissions.ts` mapa
> role→permissões), aos DTOs de utilizadores e ao `@Roles()` dos controladores.
> Removê-lo antes de existir o substituto (`Papel`/`AtribuicaoAcesso`, A1-01)
> partiria a compilação — contra a regra de manter o projecto sempre funcional.
> Sai em A1, em conjunto com o substituto.

**Aceitação — verificada:**

| Gate | API | Web |
|---|---|---|
| lint (`--max-warnings=0` / biome) | ✅ | ✅ |
| typecheck | ✅ | ✅ |
| unit | ✅ 22/22 | — |
| e2e | ✅ 3/3 | — |
| build | ✅ | ✅ |
| audit `--prod --audit-level=high` | ✅ | ✅ |

**Estimate:** 2–4 pd. **Rollback:** `git revert`; nenhum dado tocado.

> **Database caveat.** A0 removes *code*. Whether a Greenbush **database** may be dropped or
> re-baselined is `D0-05`/`D0-09` and is **not** authorised here. If production Greenbush data exists,
> M&T takes a new database and the old one is archived intact.

---

### Phase A1 — Access spine

**Objective:** complete, non-bypassable company boundary and permission model **before** operational
data exists. The phase that is expensive to retrofit.

| ID | Task | Estado |
|---|---|---|
| A1-01 | `Papel` / `Permissao` / `AtribuicaoAcesso` (§3.4) | ✅ `73f9556` |
| A1-02 | Seed dos 16 papéis e da matriz §23 como dados | ✅ `73f9556` |
| A1-03 | `PermissionGuard` + `@RequirePermission(modulo, nivel)` | ✅ `c28b117` |
| A1-04 | `ScopeGuard` — projecto / armazém / direcção | ✅ `850a264` |
| A1-05 | `ApprovalLimitGuard` — tecto em MZN por atribuição | ⏭️ **adiada para A4** — precisa de um documento real (requisição/ordem de compra) sobre o qual operar |
| A1-06 | `SoDGuard` — requisitante ≠ aprovador, com dispensa registada (§3.3) | ⏭️ **adiada para A4** — mesma razão |
| A1-07 | `ScopedPrismaService` via Prisma `$extends` (§3.3) | ✅ `4514fd3` |
| A1-08 | Convenção de entidade base — `empresaId` + colunas de actor + Decimal (§24.2) | ✅ `8acabc8` |
| A1-09 | Auditoria v2 — eventos de transição de estado, append-only | ✅ `62999d9` |
| A1-10 | Versionamento + prefixo global (§3.5) | ✅ `f43f8b7` |
| A1-11 | Catálogo de códigos de erro + envelope de paginação (§3.6) | ✅ `2ab7cbc` |
| A1-12 | Framework de alertas — entidade `Alerta`, severidade, reconhecimento, agendador BullMQ | ⏭️ **adiada para A2+** — ver nota |
| A1-13 | Repositório documental §15 — âmbito, versionamento, checksum, validades | ⏭️ **adiada** — primeiro consumidor real é o BAM (A4) |
| A1-14 | Definições por empresa + séries documentais (substitui `CompanySettings`) | ⏭️ **adiada** — sem série documental para gerir antes de A2 emitir números |
| A1-15 | Suíte de isolamento negativo (§7.2) | ⏭️ **adiada** — ver nota |
| — | Retirar o enum `UserRole` (A0-08 adiada para aqui) | ⬜ — ainda ligado ao plugin admin do Better Auth; sai quando o RBAC estiver aplicado a rotas reais |

> **A1-12/13/14/15 adiadas, com justificação.** Hoje zero endpoints HTTP tocam
> `BankAccount`/`CompanyMembership`/`AtribuicaoAcesso` além de `mine`/`select` — nenhum lê nem
> escreve um recurso operacional real. Alertas (§22) disparam sobre desvios de orçamento, prazos
> de BAM, documentos a expirar — nenhuma dessas entidades existe antes de A2. O repositório
> documental (§15) é preenchido automaticamente por submissões de BAM (A4). Séries documentais
> numeram documentos (`Requisição 00241`) que só A2+ emite. Construir qualquer um destes agora
> seria repetir o erro que corrigi em A1-09 com o `AuditService` — infra-estrutura sem
> consumidor real, sem forma honesta de a testar contra algo concreto. A suíte de isolamento
> negativo (A1-15) sofre da mesma limitação por razão simétrica: a garantia §2.3 já está
> exaustivamente coberta ao nível dos guards (103 testes, incluindo verificação empírica de que
> cada rede de segurança dispara), mas uma matriz de isolamento via HTTP real (`GET/PATCH/DELETE
> /:id` outra empresa → 404) precisa de um recurso real para sondar. Entra como parte da
> aceitação de A2 (`Projecto` é o primeiro recurso com `@RequireScope`), não como tarefa
> isolada de A1.

**Endpoints:** `/companies/mine`, `/companies/:id/select`, `/companies/:id`, `/roles`,
`/roles/:id/permissions`, `/users/:id/assignments`, `/documents`, `/documents/:id/versions`, `/alerts`,
`/alerts/:id/acknowledge`, `/group/dashboard` *(read-only)*.

**Acceptance:** no authenticated user can read, mutate, export, upload against, or infer the existence
of another company's record — proven by automated negative tests, not review. Any alert can be raised,
routed and acknowledged end-to-end. Group routes reject all writes.

**Estimate:** 30–40 pd. **Depends on:** `D0-04`, `D0-06`.

---

### Phase A2 — Obra core (§05, §06)

**Objective:** answer the founding question — *how much was spent on this phase of this building* —
without opening a spreadsheet.

| ID | Task | Estado |
|---|---|---|
| A2-01 | `Projecto` + 5/6-state machine (§5.3) with transition guards | ✅ |
| A2-02 | `NoOrcamental` — WBS: Edifício → Especialidade → Capítulo | ✅ |
| A2-03 | `ArtigoMapaQuantidades` — closed unit list (`un, ml, m2, m3, kg, vg, mês`) | ⬜ |
| A2-04 | `ComposicaoArtigo` — material ratios. **The mechanism that later blocks excess requisitions.** | ⬜ |
| A2-05 | Bill-of-quantities import (XLSX) with dry-run + validation report | ⬜ |
| A2-06 | `OrcamentoNo` — 6 cost lines + computed margin (§6.1) | ⬜ |
| A2-07 | Cost/deviation engine — motor #2 | ⬜ |
| A2-08 | `CronogramaFinanceiroLinha` — planned vs realised by month (§6.2) | ⬜ |
| A2-09 | `Prorrogacao`, `EquipaProjecto` | ⬜ |
| A2-10 | Project dashboard read models (§4.3) | ⬜ |
| A2-11 | Alerts A01–A06 | ⬜ |

**Computed contract** (§6.1 — test against signed examples, `D0-03`):

```
margem_prevista           = (valor_venda − orcamento_total) / valor_venda × 100
desvio_percentual         = (custo_real − orcamento_total) / orcamento_total × 100
custo_estimado_conclusao  = custo_real + orcamento_total × (1 − percentagem_executada/100)
margem_projectada         = (valor_venda − custo_estimado_conclusao) / valor_venda × 100
```

**Endpoints:** `/projectos` + `/:id/estado`, `/projectos/:id/nos`, `/nos/:id/artigos`,
`/artigos/:id/composicao`, `/projectos/:id/mapa-quantidades/import`, `/nos/:id/orcamento`,
`/projectos/:id/cronograma`, `/projectos/:id/dashboard`, `/projectos/:id/prorrogacoes`.

**Acceptance:** pilot BoQ imports; planned vs actual visible by building and phase; all five formulas
reproduce signed reference values to 4 dp.

**Estimate:** 40–55 pd. **Depends on:** `D0-01`, `D0-03`.

---

### Phase A3 — Measurement and treasury (§07, §08)

| ID | Task |
|---|---|
| A3-01 | `AutoMedicao` + `LinhaAuto` — Anterior / Actual / Acumulado / Por Facturar |
| A3-02 | Auto state machine + `certificado_fiscalizacao` gate |
| A3-03 | Three submission validations (§7.1) — **see conflict below** |
| A3-04 | `TrabalhoAMais` — only `aprovado` may enter an auto (§7.2) |
| A3-05 | `FacturaEmitida` with per-company fiscal series |
| A3-06 | `Recebimento` + `AlocacaoRecebimento` — one receipt settles autos across projects |
| A3-07 | `Retencao` — guarantee and withholding |
| A3-08 | Treasury indicators incl. per-project cash flow (§08) |
| A3-09 | Alerts A07–A09 |

**Computed contract** (§7.1):

```
subtotal              = Σ valor_actual
deducao_adiantamento  = subtotal × percentagem_adiantamento     -- typically 20%
contingencias         = subtotal × percentagem_contingencias    -- typically 10%
base_tributavel       = subtotal + contingencias − deducao_adiantamento
valor_iva             = base_tributavel × taxa_iva              -- default 16%
total_auto            = base_tributavel + valor_iva
```

> ### ⚠ Specification ordering conflict — decision required
>
> §7.1 requires an auto to be **rejected** if it measures articles whose material was reprovado in BAM.
> But the spec's own roadmap (§25) delivers autos in Fase 2 and BAMs in Fase 3 — the validation's
> dependency ships *after* the validation.
>
> **Recommendation:** implement two of the three validations in A3 (accumulated ≤ contracted; execution
> evidenced by consumption or attendance), and ship the BAM validation behind a flag switched on in A4.
> Moving all of A4 ahead of A3 would delay cash-flow visibility, which ranks higher. Flag to the Product
> Owner rather than silently reordering.

**Endpoints:** `/projectos/:id/autos`, `/autos/:id/linhas`, `/autos/:id/submeter|aprovar|rejeitar`,
`/autos/:id/certificado`, `/projectos/:id/trabalhos-a-mais`, `/facturas`, `/recebimentos`,
`/recebimentos/:id/alocacoes`, `/projectos/:id/tesouraria`.

**Acceptance:** a signed pilot auto reproduces line-for-line; a receipt spanning multiple projects
reconciles; `em dívida` matches the control workbook.

**Estimate:** 40–50 pd.

---

### Phase A4 — Materials and procurement (§09–§13)

**Objective:** stop the leak — diagnostic problems 3, 4, 9 and 11.

| ID | Task |
|---|---|
| A4-01 | `Material` / `CategoriaMaterial` — group-shared catalogue |
| A4-02 | `BAM` + `ItemBam` — 7 states, version chain via `bam_substituido_por`, partial approval |
| A4-03 | BAM → technical library auto-filing (§15) |
| A4-04 | `Requisicao` + `LinhaRequisicao` — 6-step approval chain (§10.1) |
| A4-05 | **Material balance engine** (motor #1) — `saldo_disponivel = planeada − consumida − em_trânsito` |
| A4-06 | **Excess block** — `excesso > 0` ⇒ only Direcção Técnica/Geral may authorise, written justification mandatory |
| A4-07 | **Purchase eligibility engine** (motor #4) — BAM state + own stock + other-site stock |
| A4-08 | `Fornecedor` — group-shared, NUIT unique, compliance docs, price history |
| A4-09 | `OrdemCompra` — mandatory `requisicao_origem_id`, no exceptions |
| A4-10 | Duplicate-payment prevention (motor #9, §11.2) |
| A4-11 | `Armazem` / `SaldoStock` / `MovimentoStock` / `Transferencia` |
| A4-12 | `Recepcao` + `LinhaConferencia` — mandatory photos (driver licence, plate, material) |
| A4-13 | Discrepancy alert — 5 simultaneous recipients, open until justified (§12.2) |
| A4-14 | `PlanoAprovisionamento` + lead-time engine (motor #3) |
| A4-15 | Joint-purchase opportunity engine (motor #10, group-level read) |
| A4-16 | Alerts A10–A22 |

**Hard rules** (§9.2): no purchase order for a material whose BAM is `Reprovado`/`Cancelado`; no
warehouse entry without an approved BAM. Enforce in the service layer **and** cover with negative tests
— these are the two failures the Direcção Técnica reported most insistently.

**Lead-time contract** (§13.1):

```
data_limite_encomenda = data_necessidade_obra − prazo_fabrico − prazo_transporte − margem_seguranca
folga_dias            = data_limite_encomenda − hoje        -- negative ⇒ already late
```

**Estimate:** 55–70 pd. *Largest phase; the eligibility engine touches BAM, stock, budget and
cross-company reads at once.*

---

### Phase A5 — People (§16, §17)

| ID | Task |
|---|---|
| A5-01 | `Colaborador` — **group-level**; NUIT/INSS unique in group |
| A5-02 | `VinculoLaboral` — **company-level**; the §2.4 decision made concrete |
| A5-03 | `AlocacaoInterEmpresas` — approval required, optional intragroup debit |
| A5-04 | `RegistoPresenca` — 4 capture methods, GPS perimeter validation |
| A5-05 | Labour-cost imputation engine (motor #5) |
| A5-06 | Absences, leave balance, cross-validation against site cover (§16.4) |
| A5-07 | Payroll (§16.5) — **scope check, see below** |
| A5-08 | Alerts A23–A28 |

**Imputation contract** (§2.4 / §17.2):

```
custo_mo_projecto = Σ (horas_presenca × custo_hora_imputado × percentagem_afectacao)
custo_imputado    = (horas_normais × custo_hora) + (horas_extra × custo_hora × factor)
```

> **Scope conflict.** `MT-MIGRATION-PLAN.md` §2 places statutory payroll **out of scope**, yet §16.5
> specifies IRPS brackets, INSS employee/employer split and a bank transfer file. Resolve before A5
> planning — a statutory payroll engine is a materially different commitment from imputing labour cost.

**Estimate:** 40–55 pd, excluding statutory payroll (+25–35 pd if confirmed in scope).

---

### Phase A6 — Fleet and subcontractors (§14, §18)

| ID | Task |
|---|---|
| A6-01 | `Viatura` + documents with validity tracking |
| A6-02 | `Viagem` — fuel estimate vs actual, cost imputed to destination project |
| A6-03 | `Abastecimento`, `Manutencao` — by km or date, whichever first |
| A6-04 | Transport request triggered by guia de remessa (§18.2) |
| A6-05 | `Subempreiteiro`, `ContratoSubempreitada`, `FaseSubempreitada` |
| A6-06 | Phase measurement, retention, delay penalty |
| A6-07 | Subcontractor delay → next-auto forecast (motor #6) |
| A6-08 | Alerts A29–A32 |

**Estimate:** 30–40 pd.

---

### Phase A7 — Tenders, expenses, consolidation (§19, §20, §04)

| ID | Task |
|---|---|
| A7-01 | `Concurso` — 8 stages, consortium support |
| A7-02 | Dynamic requirement checklist from reusable templates |
| A7-03 | Submission block while mandatory requirements unmet or documents expired (§19.3) |
| A7-04 | Adjudicated → automatic project conversion with BoQ import |
| A7-05 | Competitive intelligence (§19.4) |
| A7-06 | `DespesaImputada` — obra vs estrutura, **no default** (forces a conscious choice) |
| A7-07 | Apportionment — 4 keys (facturação / custo directo / efectivo / manual) |
| A7-08 | `MapaInvestimento` (§6.3) |
| A7-09 | Group consolidation engine (motor #7, §4.1) |
| A7-10 | Document-validity engine (motor #8) |
| A7-11 | Alerts A33–A36 |

**Estimate:** 35–45 pd.

---

### 4.1 Milestones

| Milestone | Gate | Phase |
|---|---|---|
| M0 | Clean clone passes typecheck, build, tests **and** `db:seed` | A0 |
| M1 | Cross-company isolation proven by automated negative tests on staging | A1 |
| M2 | Pilot BoQ imported; cost visible by building and phase | A2 |
| M3 | Signed auto reproduced; receipt reconciliation correct | A3 |
| M4 | Excess requisition blocked; reprovado material cannot be purchased | A4 |
| M5 | Labour cost per project reflects actual attendance, cross-company | A5 |
| M6 | Fleet and subcontractor costs imputed to projects | A6 |
| M7 | Group dashboard reconciles to per-company figures | A7 |

**Total API estimate: 272–359 person-days** (backend + QA), excluding statutory payroll. Consistent with
the companion plan's 37–46 calendar weeks at the stated team shape.

---

## 5. API contract summary

OpenAPI is generated from decorators; Swagger stays non-production (`main.ts:16`).

```
/api/v1
  /companies            mine, :id/select, :id                      A1
  /roles                :id/permissions                            A1
  /users                :id/assignments                            A1
  /documents            :id/versions                               A1
  /alerts               :id/acknowledge                            A1
  /group                dashboard, comparacoes          READ-ONLY  A1/A7
  /projectos            :id/estado, :id/dashboard                  A2
    /:id/nos            /:id/artigos, /artigos/:id/composicao      A2
    /:id/orcamento      /:id/cronograma                            A2
    /:id/autos          :id/submeter|aprovar|rejeitar              A3
    /:id/trabalhos-a-mais                                          A3
    /:id/tesouraria                                                A3
  /facturas  /recebimentos  :id/alocacoes                          A3
  /materiais /bams      :id/submeter|decidir, :id/versoes          A4
  /requisicoes          :id/validar|rever|aprovar, :id/linhas      A4
  /ordens-compra        :id/confirmar, :id/pagamentos              A4
  /fornecedores         :id/documentos, :id/precos                 A4
  /armazens             /saldos, /movimentos, /transferencias      A4
  /recepcoes            :id/conferencia                            A4
  /aprovisionamento     /plano, /prazos                            A4
  /colaboradores        :id/vinculos, :id/documentos               A5
  /alocacoes-inter-empresas                                        A5
  /presencas            /mapa-efectivo                             A5
  /viaturas  /viagens  /manutencoes                                A6
  /subempreiteiros      /contratos, /contratos/:id/fases           A6
  /concursos            :id/requisitos, :id/submeter               A7
  /despesas             /rateios                                   A7
```

**Convention:** state transitions are sub-resource `POST`s (`POST /autos/:id/aprovar`), not
`PATCH {status}`. They carry their own payload (justification, certificate, partial quantities) and
their own permission level (`A`) distinct from edit (`R`) — which maps cleanly onto the §23 C/R/A/T
matrix.

---

## 6. Data migration and compatibility

**Pattern:** expand → migrate → verify → contract (`MT-MIGRATION-PLAN.md` §6).

**A0 is the exception.** The working tree already contains
`20260813220000_remove_greenbush_domain_models`, an **additive drop migration** — it preserves the 14
Greenbush migrations and drops their tables. That is the conservative choice and works against an
existing database, at the cost of carrying dead migrations forward.

| Option | Appropriate when | Consequence |
|---|---|---|
| **Additive drop** *(current)* | A Greenbush database exists and must migrate in place | Preserves lineage; dead migrations persist; safe |
| **Re-baseline** — squash to one M&T initial migration | No Greenbush production database, or M&T gets a fresh one | Clean history; **irreversible against an existing DB**; needs `D0-05` |

**Recommendation:** keep the additive drop until `D0-05` resolves. If M&T gets a new database — the
likelier outcome, given the companion plan classifies Greenbush records as non-authoritative — squash
then, once, deliberately. Do not squash speculatively.

**Backward compatibility:** no legacy route is repurposed; Greenbush routes are deleted with their
modules and M&T routes are born under `/api/v1`. The only consumer is in-repo `web/`, so no external
deprecation window is needed — but the 21 orphaned admin route folders must go in the same change
(A0-06), or the frontend ships against a backend that no longer answers.

---

## 7. Testing

### 7.1 Per-phase gate

| Level | Requirement |
|---|---|
| Unit | Every formula in §4 tested to 4 dp against signed examples; every state machine tested for legal **and illegal** transitions |
| Integration | Every endpoint: authorised success, wrong permission level, wrong company, out-of-scope, expired assignment, over approval limit |
| Contract | OpenAPI snapshot diffed per PR; breaking change without a version bump fails CI |
| Negative isolation | §7.2, against every phase's new resources |
| Performance | p95 read < 500 ms, write < 1 s, dashboard < 3 s at pilot load (provisional until `D0-08`) |

### 7.2 Isolation matrix — every phase

User in Company A attempting Company B's record, for each company-owned resource:

| Vector | Expected |
|---|---|
| `GET /:id` | 404 (not 403 — no existence disclosure) |
| `PATCH /:id` | 404 |
| `DELETE /:id` | 404 |
| `GET /` (list) | B's records absent |
| Filter/search by known B id | Empty |
| Export/report | B's rows absent |
| Upload against B's parent | 404 |
| Aggregate count | Excludes B |
| Group read-only endpoint | Aggregate visible, operational detail not |

### 7.3 End-to-end scenarios

| # | Scenario | Proves |
|---|---|---|
| E1 | Login → select company → scoped session → switch → scope changes | §3.1 |
| E2 | User with 2 of 4 companies cannot reach the other 2 by any vector | §2.3 |
| E3 | Import BoQ → budget by building/phase → dashboard reconciles | §05/§06 |
| E4 | Requisition within plan approved; **over plan blocked**; Direcção Técnica override with justification recorded and visible | §10.2 |
| E5 | BAM reprovado → purchase order **refused**; resubmit → approved → purchase proceeds | §9.2 |
| E6 | Purchase → dispatch → receipt with mismatch → discrepancy alert to all 5 recipients → open until justified | §12.2 |
| E7 | Measure → auto approved with certificate → invoice → receipt across 2 projects → both reconcile | §07/§08 |
| E8 | M&T Serviços employee attends a Maguta site → cost lands on Maguta's project, payroll stays with M&T Serviços, intragroup debit produced | §2.4/§16.2 |
| E9 | Second payment exceeding the purchase order value → refused | §11.2 |
| E10 | Tender with an expired certificate → submission blocked until replaced | §19.3 |
| E11 | Alert fires → routed by severity → acknowledged with action → closed and audited | §22 |
| E12 | Two companies requisition the same material in one period → joint-purchase opportunity flagged at group level only | §4.1 |

E4, E5, E6, E8 and E9 map directly to diagnostic problems 3, 4, 11, 7 and 9. They are the business
case — treat them as release-blocking.

---

## 8. Quality, security, operations

### 8.1 Standards

Existing: strict-ish TypeScript, eslint + prettier, class-validator DTOs, global `ValidationPipe` with
`whitelist` + `forbidNonWhitelisted`.

Add: no `any` in new code (the 191-error `no-unsafe-*` backlog is legacy — do not extend it); Prisma
`Decimal` for all money/quantity, never `number`; Swagger decorators on every endpoint; a reserved error
code for every blocking business rule (§3.6).

### 8.2 Threat model — tenancy-specific

| Threat | Mitigation | Verified by |
|---|---|---|
| Cross-company IDOR | `ScopedPrismaService`; 404 not 403 | Negative test per resource |
| Forged `companyId` in body | `forbidNonWhitelisted` rejects; never in DTOs | Contract test |
| Self-granted assignment | Assignment writes need `T` on Utilizadores; `concedidoPor` audited | Integration test |
| Approval-limit bypass by splitting a PO | `ApprovalLimitGuard` + duplicate detection (motor #9) | Business-rule test |
| SoD bypass | `SoDGuard`; waiver needs Direcção Geral + justification | Integration test |
| Document leak via signed URL | Short-lived, company-scoped, access audited | Security review |
| Upload abuse | Existing `UPLOAD_OPTIONS` + malware scan (`D0-06`) | Integration test |
| Stored XSS via rich text | **Open** — unsanitised `dangerouslySetInnerHTML`, residual #3 | Must close before A2 UI |

### 8.3 Secrets, logging, rate limiting

Secrets in a managed vault with CI OIDC (`D0-06`); `validate-env.ts` hard-fails startup on missing
critical vars. Logs must never carry tokens, NUIT, INSS numbers or bank details — add redaction to
`LoggingInterceptor` in A1, since A5 introduces personal data at volume. The global 120/60 s throttle is
a blunt default: tighten per-route on auth, upload and export; loosen on read-heavy dashboards.

### 8.4 CI/CD and operations

**CI gates (per PR):** frozen install → lint → typecheck → unit → `prisma migrate diff` validation →
integration → OpenAPI contract diff → dependency/SAST/secret scan → build → container scan → SBOM. The
`docker` job also closes residual #7 (Dockerfiles never built with a live `docker build`).

**Deployment:** blue/green with backward-compatible migrations; migration as a controlled job before
traffic switch (`just migrate-deploy`, never on container start); canary the pilot company first.

**Monitoring — tenancy-aware signals beyond the usual:** cross-company denial rate (a spike means an
attack or a broken scope predicate); approval-limit rejections; alert backlog by severity and age
(critical unacknowledged > 24 h); engine run duration and failure rate; decimal-rounding assertion
failures in reconciliation jobs.

**Rollback:** application revert is independent and always available; feature flags per phase module.
Database rollback needs a tested reverse migration or a PITR decision by the incident commander — never
improvised.

---

## 9. Open questions

Blocking, in the order they bite:

1. **`prisma/seed.ts`** — confirm `seedAdmin` is the intended M&T seed, then delete `seed-complete.ts`. Unblocks CI. *(A0-05)*
2. **Web amputation** — delete the 21 orphaned admin routes now, or keep them building against a dead API until A2 replaces them? *(A0-06)*
3. **Migration strategy** — does a Greenbush production database exist? Keep the additive drop, or re-baseline? *(`D0-05`)*
4. **Payroll scope** — companion plan says out of scope; §16.5 specifies IRPS/INSS/bank files. Which governs? *(A5)*
5. **Auto ↔ BAM ordering** — accept the feature-flagged split in A3, or reorder A4 before A3?
6. **RLS at go-live** — required, or is application scope + DB constraints sufficient? *(`D0-04`)*
7. **Pilot company and project** — blocks A2 acceptance. *(`D0-01`)*
8. **Signed calculation examples** — at minimum one auto de medição, one budget deviation, one labour imputation. Without these, A2/A3 have no acceptance oracle. *(`D0-03`)*
9. **Biometric/GPS attendance** — owned or integrated? Changes A5 materially. *(`D0-07`)*
10. **Team shape** — estimates assume 2.0 FTE backend + 1.0 QA. Confirm or re-base.

---

## Registo de execução

### Fase A0 — 2026-08-13

**Resultado:** todos os gates de CI verdes em ambos os pacotes, pela primeira vez
desde o início da migração. O CI estava vermelho no passo `Typecheck` e passou a
verde.

| Métrica | Antes | Depois |
|---|---:|---:|
| `tsc --noEmit` (api) | 168 erros | **0** |
| eslint (api) | 191 erros / 16 avisos | **0 / 0** |
| biome (web) | 96 erros / 61 avisos | **0 / 0** |
| `pnpm audit --prod` (web) | 2 high | **0** |
| Dependências web | 18 | **7** |

**Trabalho executado além da amputação (justificado):**

1. **Dívida técnica `as any` — 14 casts removidos.** `users.service.ts` tinha 10
   `const prisma = this.prisma as any`, `auth.config.ts` 2, `users.controller.ts`
   2. Nenhum era necessário: o typecheck passa sem eles. Sozinhos representavam
   ~144 dos 191 erros de lint, porque cada cast propagava `any` por todo o método.
2. **`@types/pg`, `@types/nodemailer`, `@types/react` em falta.** Com
   `noImplicitAny: false` o `tsc` engolia os imports sem tipos em silêncio; o
   eslint type-aware é que os denunciava. Instalados — `Pool`, `nodemailer` e
   `React` passam a ser verificados a sério.
3. **`src/generated/**` excluído do lint.** É reescrito a cada `prisma generate`;
   reportava 20 erros que ninguém podia corrigir.
4. **Acessibilidade — 6 correcções reais**, não silenciamento: backdrops de modal
   fora da árvore de acessibilidade (3 modais), `role="dialog"` + `aria-label` no
   modal de utilizadores, tecla Escape adicionada ao `file-preview-modal` (não
   tinha *nenhuma* forma de fechar por teclado), `<li onClick>` inacessível
   removido em notificações (o botão dedicado já cobria a acção), e `FieldLabel`/
   `Field` deixam de emitir `<label>` órfã quando não há controlo associado.
5. **`useExhaustiveDependencies` — 3 supressões, não correcções.** O biome
   marcava as suas próprias sugestões como *unsafe* e tinha razão: em
   `Sidebar.tsx` incluir `nav`/`pathname` reporia os grupos que o utilizador
   abriu; remover `pathname` do efeito de fechar popover faria-o correr só na
   montagem. Substituídos `eslint-disable` mortos (o web usa biome) por
   supressões de biome com o motivo escrito.

**Residuais do `MT-MIGRATION-PLAN.md` fechados de caminho:**

| # | Residual | Como fechou |
|---|---|---|
| 1 | Typo `SERVICE_ACCES_TOKEN` em `api/.env` | Corrigido (A0-09) |
| 2 | `xlsx` preso na 0.18.5 com 2 CVEs high, sem correcção no npm | **Dependência removida** — só a usavam rotas apagadas. Não foi preciso decidir sobre confiar no CDN da SheetJS |
| 3 | XSS armazenado via `dangerouslySetInnerHTML` sem sanitização | **Desapareceu** — vivia em `projects/[id]/page.tsx`, apagada. Zero ocorrências no repositório |
| 4 | Backlog de 191 erros eslint na API | **Zerado** |
| 5 | Backlog de 96 erros biome no web | **Zerado** |
| 6 | CI vermelho no dia em que for ligado | **Verde** em todos os gates |

**Bugs pré-existentes encontrados e corrigidos:**

- `prisma/seed.ts` chamava `seedComplete()` nos **dois** ramos do `if`, e o
  `seedAdmin` importado nunca era invocado — `SEED_MODE=admin` corria na verdade
  o seed completo do Greenbush. Além disso o `process.exit(1)` dentro do `try`
  impedia o `finally` de correr, deixando ligações por fechar.
- `file-preview-modal.tsx` não tinha qualquer forma de fechar por teclado.

**Não tocado:** nenhuma base de dados. A migração
`20260813220000_remove_greenbush_domain_models` é aditiva (drop das tabelas
Greenbush, preservando o histórico de migrações) e continua a aguardar `D0-05`
antes de correr contra qualquer base de dados com dados reais.

## Appendix A — Specification traceability

| Spec § | Subject | Phase |
|---|---|---|
| §02, §03, §23, §24.1 (grupo/acesso) | Multi-company, RBAC, audit | A1 |
| §15 | Technical repository | A1 |
| §04 | Dashboards | A1 (frame) / A2 / A7 (group) |
| §05, §06 | Projects, WBS, budget, schedule | A2 |
| §07, §08 | Measurement, invoicing, treasury | A3 |
| §09–§13 | BAM, requisitions, purchasing, stock, provisioning | A4 |
| §16, §17 | HR, employment link, attendance | A5 |
| §14, §18 | Subcontractors, fleet | A6 |
| §19, §20 | Tenders, expenses, cost centres | A7 |
| §21 | 10 decision engines | #1,#3,#4,#9,#10 → A4 · #2 → A2 · #5 → A5 · #6 → A6 · #7,#8 → A7 |
| §22 | 36 alerts | Framework A1; catalogue per phase |
| §24.2 | Cross-cutting data rules | A1 convention, enforced throughout |
| §25 | Business roadmap | Reconciled in §4 |

## Appendix B — Alert distribution

| Phase | Alerts | Count |
|---|---|---|
| A1 | framework only | 0 |
| A2 | A01–A06 | 6 |
| A3 | A07–A09 | 3 |
| A4 | A10–A22 | 13 |
| A5 | A23–A28 | 6 |
| A6 | A29–A32 | 4 |
| A7 | A33–A36 | 4 |
| | **Total** | **36** |
