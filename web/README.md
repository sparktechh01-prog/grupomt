# Web — Greenbush Event Production

Esta aplicação web é a camada de interface do sistema Greenbush. O objetivo é dar visibilidade ao pipeline de eventos e permitir que as equipas operem sobre pedidos, propostas, projetos, recursos e dashboards com uma experiência simples e organizada.

## Objetivo

A interface web deve apoiar os principais fluxos do negócio:

- visualizar o estado de pedidos e propostas;
- acompanhar projetos em execução;
- consultar informação financeira e de margem;
- gerir dados de equipa, fornecedores e assiduidade;
- apresentar uma visão executiva para a direção.

## Estado atual

A versão atual do frontend é uma base inicial com:

- estrutura Next.js + React;
- página inicial com mensagem de contexto e exemplo de payload da API;
- ligação preparada para evolução para os módulos do produto.

## Como correr

```bash
cd web
pnpm install
pnpm dev
```

A interface deverá ficar acessível ao browser em http://localhost:3000, dependendo da configuração do ambiente.

## Direcionamento funcional esperado

Os próximos passos da interface devem incluir páginas e componentes para:

- dashboard executivo;
- lista e detalhe de pedidos;
- criação e revisão de propostas;
- gestão de projetos em curso;
- calendário de datas críticas;
- painéis financeiros;
- gestão de staff e assiduidade.

## Princípios de UX

A interface deve seguir as regras definidas no produto:

- uso preferencial de tabelas para visualização de dados operacionais;
- calendário apenas para datas críticas;
- navegação simples para utilizadores com papéis diferentes;
- separação clara entre informação do cliente e gestão interna.

## Integração com a API

A aplicação web é pensada para consumir os endpoints da API do backend, sendo o health check um ponto inicial de validação da comunicação entre frontend e backend.

## Próximos passos

- criar layout base por módulos;
- implementar páginas de pipeline comercial;
- integrar os dados de projetos e propostas;
- adicionar autenticação e permissões por role.
