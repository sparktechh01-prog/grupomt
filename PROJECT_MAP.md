# Project Map

> Fonte de verdade sobre onde as coisas estão nesta aplicação.
> Consulte antes de criar; atualize depois de qualquer mudança estrutural.

**Estado:** fundação multi-empresa do Grupo M&T. O domínio Greenbush (eventos)
foi removido na fase A0 — ver [API-IMPLEMENTATION-PLAN.md](API-IMPLEMENTATION-PLAN.md) §2.
Os módulos de obra entram nas fases A2–A7.

## Páginas & Rotas

| Página | Rota | Caminho do ficheiro | Descrição |
|--------|------|----------------------|-----------|
| Root redirect | / | web/src/app/page.tsx | Redireciona para /login |
| Login | /login | web/src/app/(auth)/login/page.tsx | Tela de login (sem sidebar) |
| Recuperar palavra-passe | /forgot-password | web/src/app/(auth)/forgot-password/page.tsx | Pedido de reposição por email |
| Alterar palavra-passe | /change-password | web/src/app/(auth)/change-password/page.tsx | Alteração obrigatória no primeiro acesso |
| Dashboard | /admin/dashboard | web/src/app/(dashboard)/admin/dashboard/page.tsx | Provisório. Painéis §04 chegam em A1/A2/A7 |
| Utilizadores | /admin/users | web/src/app/(dashboard)/admin/users/page.tsx | Gestão de utilizadores da plataforma |
| Notificações | /admin/notifications | web/src/app/(dashboard)/admin/notifications/page.tsx | Lista de notificações com filtro lidas/por ler |
| Perfil | /admin/profile | web/src/app/(dashboard)/admin/profile/page.tsx | Perfil do utilizador autenticado |
| Ajuda | /admin/help | web/src/app/(dashboard)/admin/help/page.tsx | Página de ajuda |

## Route Groups

| Grupo | Pasta | Para que serve |
|-------|-------|----------------|
| (auth) | web/src/app/(auth)/ | Páginas públicas sem layout de dashboard |
| (dashboard) | web/src/app/(dashboard)/ | Páginas protegidas com Sidebar + Navbar |

## Layouts

| Layout | Aplica-se a | Caminho do ficheiro |
|--------|------------|----------------------|
| Root Layout | todas as rotas | web/src/app/layout.tsx |
| Admin Layout | /admin/* | web/src/app/(dashboard)/admin/layout.tsx |

## Clientes de API (web/src/lib)

| Ficheiro | Cobre |
|----------|-------|
| api.ts | Wrapper base de fetch (get/post/patch/put/delete) |
| auth-client.ts | Better Auth client (sessão, login, logout) |
| users-api.ts | /api/users |
| notifications-api.ts | /api/notifications |
| roles.ts | Etiquetas de papel (temporário — sai com `UserRole` em A1) |
| utils.ts | Utilitários genéricos |

## Módulos da API (api/src)

| Módulo | Rotas | Estado |
|--------|-------|--------|
| users | /api/users | Activo |
| companies | /api/companies | Activo — selector de contexto de empresa |
| notifications | /api/notifications | Activo |
| health | /api/health | Activo |
| auth | Better Auth | Activo |
| audit | — | Transversal (@Global) |
| mailer | — | Transversal |
| common | — | Filtros, interceptors, middleware, storage |

## Tabelas (Prisma)

| Tabela | Para que serve |
|--------|----------------|
| User | Utilizadores da plataforma (campo `role` — enum temporário, sai em A1) |
| Session | Better Auth + `activeCompanyId` (contexto de empresa da sessão) |
| Account / Verification | Better Auth — não alterar estrutura |
| Group | Grupo M&T — nível de consolidação acima de Company |
| Company | Empresa do grupo (NUIT, regime IVA, moeda, alvará, cor, logótipo) |
| BankAccount | Contas bancárias por empresa, nunca consolidadas |
| CompanyMembership | Acesso utilizador↔empresa (versão mínima; RBAC completo em A1) |
| AuditLog | Auditoria de operações POST/PATCH/DELETE |
| Notification | Notificações in-app por utilizador |

## Removido na fase A0

Domínio Greenbush (eventos), sem contraparte no Mapa Funcional M&T:

- **API:** leads, proposals, client-portal, catalog, tasks, clients, analytics, financial, access-control, settings, projects, staff, suppliers
- **Web:** orders, proposals, clients, equipment, tasks, teams, calendar, finance, attendance, projects, staff, suppliers, settings, access, portal
- **Prisma:** 65 modelos/enums (migração `20260813220000_remove_greenbush_domain_models`)

Os conceitos que voltam noutra forma estão mapeados em
[API-IMPLEMENTATION-PLAN.md](API-IMPLEMENTATION-PLAN.md) §2.2.
