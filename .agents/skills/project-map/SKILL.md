---
name: project-map
description: Mantém e consulta um ficheiro PROJECT_MAP.md na raiz do projeto que registra onde cada página/rota está localizada e como chegar lá, além de um resumo das tabelas de banco de dados existentes. Use esta skill sempre que estiver a desenvolver, adicionar, mover ou criar qualquer parte de uma aplicação React/Next.js — páginas, rotas, componentes de página, ou tabelas Prisma/banco de dados — mesmo que o usuário não peça explicitamente para "consultar o mapa". Use SEMPRE antes de criar uma nova página ou rota (para evitar duplicar uma já existente) e SEMPRE antes de criar uma nova tabela de banco de dados (para verificar se uma tabela existente já pode ser reutilizada por múltiplos tipos de usuário em vez de criar uma nova). Atualize o PROJECT_MAP.md automaticamente, na mesma resposta, sempre que uma página, rota ou tabela for criada, movida, renomeada ou removida.
---

# Project Map

Esta skill mantém um ficheiro `PROJECT_MAP.md` na raiz do projeto que funciona como
fonte de verdade sobre "onde as coisas estão" na aplicação. O objetivo é evitar dois
problemas comuns em projetos que crescem ao longo de várias sessões:

1. Recriar uma página/rota que já existe porque o contexto se perdeu.
2. Criar uma tabela de banco de dados nova quando uma tabela existente já serve
   (ex: criar `AdminUser` e `ClientUser` separados quando bastaria um `User` com
   um campo `role`).

## Fluxo de trabalho (sempre seguir esta ordem)

### 1. No início de qualquer tarefa na aplicação

Antes de escrever qualquer código, verifique se existe `PROJECT_MAP.md` na raiz
do projeto.

- **Se existir**: leia-o primeiro. Ele diz que páginas/rotas e tabelas já existem.
- **Se não existir**: crie-o agora, escaneando o projeto:
  - Rotas: estrutura de pastas em `app/` (Next.js App Router) ou `pages/`
    (Pages Router) — cada pasta com `page.tsx`/`page.jsx` é uma rota.
  - Tabelas: modelos definidos em `prisma/schema.prisma`.

### 2. Antes de criar uma nova página ou rota

- Procure no `PROJECT_MAP.md` se já existe algo com propósito semelhante
  (não só nome idêntico — considere a intenção. Ex: "página de perfil do
  usuário" pode já existir como `/account`).
- Se existir algo reaproveitável, prefira estender/reutilizar em vez de
  duplicar.
- Só crie uma rota nova se genuinamente não houver nada equivalente.

### 3. Antes de criar uma nova tabela no schema Prisma

- Verifique a seção de tabelas do `PROJECT_MAP.md` e o `prisma/schema.prisma`.
- Se diferentes tipos de usuário (ex: admin, cliente, funcionário) podem
  compartilhar a mesma entidade, **prefira uma tabela única com um campo
  discriminador** (ex: `role: Role` enum) em vez de tabelas paralelas
  (`Admin`, `Client`, `Employee` separados).
- Só crie uma tabela nova quando os dados forem genuinamente de natureza
  diferente (ex: `Order` e `Product` continuam sendo tabelas distintas —
  a regra é sobre reutilizar por *tipo de usuário*, não forçar tudo numa
  tabela só).
- Se ficar em dúvida se deve reutilizar ou criar nova, pergunte ao usuário
  antes de decidir.

### 4. Depois de qualquer mudança estrutural

Sempre que você criar, mover, renomear ou remover uma página, rota ou tabela,
**atualize o `PROJECT_MAP.md` na mesma resposta**, antes de considerar a
tarefa concluída. Não deixe para depois.

## Formato do PROJECT_MAP.md

Mantenha entradas curtas — uma linha por item, sem parágrafos longos. Use
este formato:

```markdown
# Project Map

> Fonte de verdade sobre onde as coisas estão nesta aplicação.
> Consulte antes de criar; atualize depois de qualquer mudança estrutural.

## Páginas & Rotas

| Página | Rota | Caminho do ficheiro | Descrição |
|--------|------|----------------------|------------|
| Home | / | app/page.tsx | Landing page pública |
| Login | /login | app/login/page.tsx | Formulário de login |
| Perfil | /account | app/account/page.tsx | Perfil do usuário logado |

## Tabelas (Prisma)

| Tabela | Para que serve |
|--------|----------------|
| User | Todos os tipos de usuário (campo `role` diferencia admin/cliente/etc) |
| Order | Pedidos feitos pelos clientes |
```

- A tabela de Páginas & Rotas deve refletir exatamente a estrutura de pastas
  atual (Next.js define rota = estrutura de pastas, então o caminho do
  ficheiro já indica como chegar lá).
- A tabela de Tabelas do banco lista só nome + propósito em uma frase —
  não repita o schema completo aqui (isso já está em `prisma/schema.prisma`).

## Notas

- Se o projeto não for Next.js/Prisma, adapte o escaneamento inicial
  (passo 1) à stack real, mas mantenha a mesma estrutura de ficheiro e o
  mesmo fluxo de trabalho.
- Se o `PROJECT_MAP.md` existente estiver desatualizado em relação ao
  código real (ex: uma pasta foi apagada manualmente), corrija-o ao notar
  a divergência, mesmo que não tenha sido você a causar a mudança.
