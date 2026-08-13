# Seeds (demo Sparktech)

Estrutura ilustrativa; sem dados reais. Ver norma na raíz do repositório `architecture`:

- **[Seeds e dados de teste por serviço](../../../README.md#seeds-e-dados-de-teste-por-serviço)**

| Ficheiro / ideia | Uso típico |
|------------------|-----------|
| `seed.development.stub.ts` | Script ou insert mínimos para desenvolvedor (`compose.dev.yml`). |
| `seed.test.min.stub.ts` | Base mínima que os **testes** enriquecem durante a corrida. |
| `seed.test.app.stub.ts` | Cenário “quase inteiro” manipulável por suites de integração/E2E. |
| `seed.production.note.md` | **Só texto:** regras e avisos para qualquer dados iniciais em produto (backend). |

Aqui apenas existem stubs comentados — copie para o seu monorepo e preencha com Prisma/raw SQL/eventos conforme stack.
