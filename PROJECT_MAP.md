# Project Map

> Fonte de verdade sobre onde as coisas estão nesta aplicação.
> Consulte antes de criar; atualize depois de qualquer mudança estrutural.

## Páginas & Rotas

| Página | Rota | Caminho do ficheiro | Descrição |
|--------|------|----------------------|-----------|
| Root redirect | / | web/src/app/page.tsx | Redireciona para /login |
| Login | /login | web/src/app/(auth)/login/page.tsx | Tela de login (sem sidebar) |
| Dashboard | /admin/dashboard | web/src/app/(dashboard)/admin/dashboard/page.tsx | Home do painel |
| Pedidos (lista) | /admin/orders | web/src/app/(dashboard)/admin/orders/page.tsx | Tabela de pedidos com filtros e paginação |
| Novo pedido | /admin/orders/new | web/src/app/(dashboard)/admin/orders/new/page.tsx | Wizard de 4 passos para criar pedido |
| Detalhe pedido | /admin/orders/[id] | web/src/app/(dashboard)/admin/orders/[id]/page.tsx | Vista de detalhe de um pedido |
| Propostas (lista) | /admin/proposals | web/src/app/(dashboard)/admin/proposals/page.tsx | Tabela de propostas com filtros e paginação |
| Detalhe proposta | /admin/proposals/[id] | web/src/app/(dashboard)/admin/proposals/[id]/page.tsx | Vista de detalhe de uma proposta (técnica + financeira) |
| Projectos (lista) | /admin/projects | web/src/app/(dashboard)/admin/projects/page.tsx | Tabela de projectos com filtros e paginação |
| Detalhe projecto | /admin/projects/[id] | web/src/app/(dashboard)/admin/projects/[id]/page.tsx | 5 tabs: Visão Geral, Materiais, Equipa, Tarefas, Documentos |
| Tarefas (lista) | /admin/tasks | web/src/app/(dashboard)/admin/tasks/page.tsx | Tabela de tarefas com filtros e acções inline |
| Nova tarefa | /admin/tasks/new | web/src/app/(dashboard)/admin/tasks/new/page.tsx | Wizard de 3 passos para criar tarefa (contexto → detalhes → prioridade) |
| Detalhe tarefa | /admin/tasks/[id] | web/src/app/(dashboard)/admin/tasks/[id]/page.tsx | Vista de detalhe de uma tarefa com avanço de estado |
| Editar tarefa | /admin/tasks/[id]/edit | web/src/app/(dashboard)/admin/tasks/[id]/edit/page.tsx | Formulário de edição de tarefa |
| Equipamentos | /admin/equipment | web/src/app/(dashboard)/admin/equipment/page.tsx | Catálogo de equipamentos (placeholder) |
| Fornecedores | /admin/suppliers | web/src/app/(dashboard)/admin/suppliers/page.tsx | Tabela de fornecedores com painel deslizante para criar/editar |
| Clientes (CRM) | /admin/clients | web/src/app/(dashboard)/admin/clients/page.tsx | CRM de clientes (placeholder) |
| Staff | /admin/staff | web/src/app/(dashboard)/admin/staff/page.tsx | Gestão de staff (placeholder) |
| Assiduidade | /admin/attendance | web/src/app/(dashboard)/admin/attendance/page.tsx | Controlo de assiduidade, justificação e folhas mensais |
| Calendário | /admin/calendar | web/src/app/(dashboard)/admin/calendar/page.tsx | Calendário de projectos com exportação PDF |
| Níveis de acesso | /admin/access-levels | web/src/app/(dashboard)/admin/access-levels/page.tsx | Gestão de permissões (placeholder) |
| Definições | /admin/settings | web/src/app/(dashboard)/admin/settings/page.tsx | Definições da empresa (placeholder) |
| Perfil | /admin/profile | web/src/app/(dashboard)/admin/profile/page.tsx | Página de perfil do utilizador autenticado (editar nome/telefone/área + alterar palavra-passe) |
| Notificações | /admin/notifications | web/src/app/(dashboard)/admin/notifications/page.tsx | Lista de notificações do utilizador com filtro lidas/por ler e marcar como lidas |
| Financeiro | /admin/finance | web/src/app/(dashboard)/admin/finance/page.tsx | Dashboard financeiro: KPIs, tendência mensal, estado dos projectos, últimos pagamentos, dívidas |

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

## Componentes partilhados

| Componente | Caminho | Usado em |
|------------|---------|----------|
| FieldLabel / FieldInput / FieldTextarea / FieldSelect / FieldError | web/src/components/ui/form-fields.tsx | Formulários (new order, etc.) |
| RowMenu | web/src/app/(dashboard)/admin/orders/_components/RowMenu.tsx | Tabela de pedidos |
| AdminSidebarClient | web/src/components/sidebar/nav/AdminSidebarClient.tsx | Admin layout |
| adminNav | web/src/components/sidebar/nav/adminNav.ts | Config da navegação admin |

## Tabelas (Prisma)

| Tabela | Para que serve |
|--------|----------------|
| User | Utilizadores da plataforma (campo `role` diferencia admin/gestor/cliente/etc.) |
| Session / Account / Verification | Better Auth — não alterar estrutura |
| Group | Fase 2 (MT) — Grupo M&T, nível de consolidação acima de Company |
| Company | Fase 2 (MT) — empresa do grupo (NUIT, regime IVA, moeda, alvará, etc.) |
| BankAccount | Fase 2 (MT) — contas bancárias por empresa, nunca consolidadas |
| CompanyMembership | Fase 2 (MT) — acesso utilizador↔empresa (versão mínima; âmbito/RBAC completo ainda por fazer) |
| UserPermission | Permissões por secção e nível (VIEW/EDIT) por utilizador |
| Client | Clientes (empresas/contactos) — ligação opcional a User para portal |
| Tag / ClientTag / ProjectTag | Tags partilhadas entre clientes e projectos |
| FutureBriefing | Oportunidades futuras sem pedido formal ainda |
| CommunicationLog | Histórico de comunicações com clientes |
| Lead | Pedidos (pipeline entrada) — origen → proposta |
| LeadCondition | Condicionantes de um pedido |
| LeadAttachment | Anexos de um pedido |
| Proposal | Propostas (técnica + financeira) — geradas a partir de Lead |
| ProposalTechnical | Secção técnica da proposta (estado independente) |
| ProposalFinancial | Secção financeira da proposta com linhas e totais |
| ProposalLine | Linhas da proposta financeira (itens do catálogo ou avulsos) |
| Project | Projectos — gerados a partir de Proposta aprovada |
| ProjectDocument | Documentos (URL) anexados a um projecto |
| ProjectTeam | Utilizadores com visibilidade no projecto |
| ProjectStatusHistory | Histórico de alterações de estado do projecto |
| Task | Tarefas polimórficas (Lead / Proposal / Project) |
| PhotoProof | Provas fotográficas associadas a tarefas |
| ChecklistTemplate / ChecklistTemplateItem | Templates de tarefas por categoria de projecto |
| CatalogItem | Catálogo de equipamentos/serviços (internos e externos) |
| BundleItem | Sub-itens de um bundle no catálogo |
| EquipmentAllocation | Alocação de equipamento a projecto (controlo de disponibilidade) |
| Supplier | Fornecedores externos |
| SupplierPayment | Pagamentos a fornecedores por projecto |
| Staff | Colaboradores operacionais (distinto de User) |
| Team / TeamMember | Equipas de staff |
| StaffAllocation | Alocação de staff a projectos (base de cálculo de custo) |
| Attendance | Registo de assiduidade por staff e data |
| StaffAttendanceSheet | Folhas/listas de presença assinadas (múltiplas por staff/mês) |
| DynamicForm / FormResponse | Formulários dinâmicos do portal do cliente |
| Invoice | Referências a facturas/recibos externos |
| CompanySettings | Configuração global da empresa (entidade única) |
| ImportantDate | Feriados e datas sazonais |
| AuditLog | Auditoria automática de todas as operações POST/PATCH/DELETE |
| Notification | Notificações in-app por utilizador |
