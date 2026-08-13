# Greenbush Event Production

Este repositório contém a base de desenvolvimento de uma plataforma integrada de gestão operacional para a Greenbush Event Production, empresa de organização de eventos em Maputo, Moçambique. A visão do produto é unificar o ciclo de vida de um evento numa mesma solução: desde o pedido inicial, passando pela proposta técnica e financeira, até à execução do projeto e ao encerramento com histórico e métricas.

Os documentos de referência usados para esta estrutura foram:

- Greenbush_Guia_do_Sistema.docx
- Greenbush_Especificacao_Funcional_Detalhada (4).docx

## O que é o sistema

A Greenbush não é um ERP tradicional nem um sistema de faturação standalone. O objetivo é ser uma plataforma operacional para a gestão de eventos, com foco em:

- pipeline comercial e operacional;
- controlo de custos, margens e orçamento;
- gestão de equipa, fornecedores e equipamento;
- acompanhamento de projetos em curso;
- dashboards executivos e relatórios;
- histórico de propostas e projetos.

## Principais papéis de utilizador

- Direção/Admin: visão executiva, estado global dos projetos, controlo financeiro e configuração.
- Equipa comercial: gestão de pedidos, leads e propostas.
- Produtor de eventos: gestão operacional do projeto, tarefas, checklists e recursos.
- Equipa financeira: controlo de custos, pagamentos e comparações com o orçamento.
- Equipa de RH: assiduidade, presença e planeamento de staff.

## Fluxo de negócio central

O pipeline principal segue sempre a sequência:

1. Pedido
2. Proposta técnica e financeira
3. Projeto
4. Execução e encerramento

Cada etapa herda informação da anterior e serve de base para a seguinte, mantendo consistência entre comercial, produção e finanças.

## Módulos previstos

- Gestão de pedidos e leads
- Criação e gestão de propostas
- Gestão de projetos e eventos
- Planeamento de tarefas, checklists e cronogramas
- Gestão de equipa, assiduidade e recursos humanos
- Gestão de equipamento e fornecedores
- Controlo financeiro, orçamento e margem
- Dashboards e reporting executivo
- Portal do cliente (visão informativa, sem duplicação de canais)

## Princípios de desenho

- O fluxo principal é apresentado em tabela, ordenável por prioridade e data.
- O calendário é reservado para datas críticas como montagem, desmontagem e assiduidade.
- Gestão de utilizadores da plataforma e gestão de staff são funções separadas.
- O portal do cliente é one-way: o cliente visualiza informação, mas não substitui os canais de comunicação existentes.

## Arquitetura do repositório

Este monorepo está organizado em duas partes principais:

- api/: backend em NestJS + TypeScript para regras de negócio, integrações e endpoints.
- web/: frontend em Next.js + React para a camada de interação do utilizador.

A estrutura atual já inclui um scaffold inicial com:

- API com health check protegido;
- frontend inicial com visualização do fluxo e fixture de exemplo;
- configuração de desenvolvimento local com Docker Compose e just.

## Como correr localmente

### Pré-requisitos

- Node.js 20+ ou 22+
- pnpm
- Docker e Docker Compose (opcional, para ambientes locais mais completos)

### Instalação

```bash
pnpm install
```

### API

```bash
cd api
pnpm install
pnpm run bootstrap
pnpm run start:dev
```

A API expõe o endpoint de health protegido:

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3000/api/health/so
```

### Web

```bash
cd web
pnpm install
pnpm dev
```

A aplicação web ficará disponível em http://localhost:3000 ou na porta configurada pelo ambiente.

### Utilitários adicionais

```bash
cd api
pnpm test
pnpm run test:e2e
```

```bash
cd ..
docker compose -f compose.dev.yml --profile minimal up -d noop
```

## Estado atual do projeto

A implementação presente neste repositório ainda está em fase inicial e foca a base arquitetural e operacional do produto. O objetivo desta fase é preparar a infraestrutura, a estrutura de monorepo e os pontos de integração para que os módulos de negócio descritos na especificação possam ser implementados de forma incremental.

## Próximos passos recomendados

- Implementar o módulo de pedidos e leads.
- Criar o fluxo de propostas técnica e financeira.
- Construir a gestão de projetos e tarefas.
- Integrar orçamentos, custos e margens.
- Adicionar painéis executivos e relatórios.
- Introduzir autenticação, permissões e dados reais.

## Referência funcional

A documentação funcional completa do produto encontra-se nos documentos anexados ao projeto e deverá ser usada como referência para evolução do sistema.
