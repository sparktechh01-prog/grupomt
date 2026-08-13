# API — Greenbush Event Production

Esta API é a camada de backend do sistema Greenbush, responsável por suportar o fluxo operacional de eventos desde o pedido inicial até à execução do projeto.

## Objetivo

A API é o ponto central de integração para:

- gestão do pipeline comercial e operacional;
- regras de negócio para propostas, projetos e recursos;
- validação e normalização de dados;
- endpoints de saúde e observabilidade;
- futura integração com bases de dados, ficheiros e serviços externos.

## Estado atual

A implementação atual está em fase inicial e inclui:

- aplicação NestJS com módulo principal e módulo de health;
- endpoint protegido para verificação de disponibilidade do serviço;
- estrutura preparada para evolução para módulos de pedidos, propostas, projetos e financeiro.

## Endpoints atuais

### Health check

- GET /api/health/so
- Requer Bearer token no cabeçalho Authorization

Exemplo:

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3000/api/health/so
```

## Arquitetura técnica

- NestJS + TypeScript
- Express
- Zod para validação de configuração
- Jest para testes unitários e e2e

## Como correr

```bash
cd api
pnpm install
pnpm run bootstrap
pnpm run start:dev
```

## Variáveis de ambiente

A aplicação lê variáveis de ambiente para configuração de runtime, nome do serviço, ambiente e origem do frontend. Os valores principais a considerar são:

- PORT
- WEB_ORIGIN
- SERVICE_ENVIRONMENT
- SERVICE_NAME
- SERVICE_STACK
- SERVICE_DEPLOYMENT_SERVER
- SERVICE_PROJECT
- DATABASE_URL (opcional, para cenários com base de dados real)

## Testes

```bash
cd api
pnpm test
pnpm run test:e2e
```

## Próximos passos

- implementar módulos de pedidos e propostas;
- ligar o backend a uma base de dados persistente;
- adicionar autenticação e autorização;
- expor endpoints de projetos, equipes, fornecedores e financeiro.
