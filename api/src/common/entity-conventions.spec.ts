import { readFileSync } from 'fs';
import { join } from 'path';
import { COMPANY_SCOPED_MODELS } from './company-scoped-models';

/**
 * Aplica a convenção de entidade operacional do Mapa Funcional §24.2,
 * documentada no schema.prisma acima de "GRUPO E EMPRESAS". Mesma estratégia
 * de company-scoped-models.spec.ts: lê o ficheiro directamente, para falhar
 * mesmo que o cliente gerado esteja desactualizado.
 */

/**
 * Modelos que satisfazem `criadoPor` com um nome diferente, e o motivo. Uma
 * entrada aqui é uma decisão escrita e revista — não um esquecimento.
 */
const CRIADO_POR_EXEMPTIONS: Record<string, string> = {
  AtribuicaoAcesso:
    'concedidoPor faz o papel de criadoPor — quem cria uma atribuição é sempre quem a concede; duplicar o campo guardaria o mesmo valor duas vezes.',
};

/**
 * Campos Decimal que não são dinheiro nem quantidade, e por isso ficam fora
 * da regra 4/5 (percentagens, taxas, ...).
 */
const DECIMAL_EXEMPTIONS: Record<string, string> = {
  'Company.defaultVatRate':
    'Percentagem (taxa_iva_padrao), não dinheiro nem quantidade.',
  'Projecto.percentagemAdiantamento':
    'Percentagem contratual, não dinheiro nem quantidade.',
  'Projecto.percentagemContingencias':
    'Percentagem contratual, não dinheiro nem quantidade.',
  'Projecto.taxaIva': 'Percentagem (taxa_iva), não dinheiro nem quantidade.',
};

const MONEY_PRECISION = '@db.Decimal(19, 4)';
const QUANTITY_PRECISION = '@db.Decimal(18, 3)';

describe('Convenção de entidade operacional (§24.2)', () => {
  const schema = readFileSync(
    join(__dirname, '..', '..', 'prisma', 'schema.prisma'),
    'utf-8',
  );

  function corpoDoModelo(nome: string): string {
    const m = new RegExp(`^model\\s+${nome}\\s*\\{([\\s\\S]*?)^\\}`, 'm').exec(
      schema,
    );
    if (!m) throw new Error(`Modelo '${nome}' não encontrado no schema.`);
    return m[1];
  }

  describe('regra 1 — companyId, actor tracking, timestamps', () => {
    it.each([...COMPANY_SCOPED_MODELS])('%s cumpre a convenção', (nome) => {
      const corpo = corpoDoModelo(nome);
      const tem = (campo: string) =>
        new RegExp(`^\\s*${campo}\\s+\\w`, 'm').test(corpo);

      expect(tem('companyId')).toBe(true);
      expect(tem('createdAt')).toBe(true);
      expect(tem('updatedAt')).toBe(true);

      const exemptedCriadoPor = CRIADO_POR_EXEMPTIONS[nome];
      if (!exemptedCriadoPor) {
        expect(tem('criadoPor')).toBe(true);
      }
      expect(tem('actualizadoPor')).toBe(true);
    });

    it('nenhuma isenção de criadoPor existe sem motivo escrito', () => {
      for (const [modelo, motivo] of Object.entries(CRIADO_POR_EXEMPTIONS)) {
        expect(COMPANY_SCOPED_MODELS.has(modelo)).toBe(true);
        expect(motivo.trim().length).toBeGreaterThan(20);
      }
    });
  });

  describe('regras 4-5 — precisão de Decimal', () => {
    /** Todas as declarações `campo Decimal ... @db.Decimal(p, s)` do schema. */
    function todosOsDecimais(): {
      modelo: string;
      campo: string;
      db: string;
    }[] {
      const out: { modelo: string; campo: string; db: string }[] = [];
      const modelRe = /^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm;
      let m: RegExpExecArray | null;
      while ((m = modelRe.exec(schema)) !== null) {
        const [, modelo, corpo] = m;
        const fieldRe = /^\s*(\w+)\s+Decimal\b.*$/gm;
        let f: RegExpExecArray | null;
        while ((f = fieldRe.exec(corpo)) !== null) {
          const linha = f[0];
          const dbMatch = /@db\.Decimal\(\d+,\s*\d+\)/.exec(linha);
          out.push({
            modelo,
            campo: f[1],
            db: dbMatch?.[0] ?? '<sem @db.Decimal>',
          });
        }
      }
      return out;
    }

    it('encontra campos Decimal no schema (o parser não silenciou)', () => {
      expect(todosOsDecimais().length).toBeGreaterThan(0);
    });

    it('todo o Decimal é dinheiro (19,4), quantidade (18,3), ou isenção escrita', () => {
      const invalidos = todosOsDecimais()
        .filter((d) => !DECIMAL_EXEMPTIONS[`${d.modelo}.${d.campo}`])
        .filter((d) => d.db !== MONEY_PRECISION && d.db !== QUANTITY_PRECISION);

      expect({
        invalidos,
        dica: `Use ${MONEY_PRECISION} para dinheiro, ${QUANTITY_PRECISION} para quantidade, ou registe uma isenção em DECIMAL_EXEMPTIONS com motivo.`,
      }).toEqual({
        invalidos: [],
        dica: expect.any(String) as unknown,
      });
    });

    it('nenhuma isenção de Decimal existe sem motivo escrito', () => {
      for (const [campo, motivo] of Object.entries(DECIMAL_EXEMPTIONS)) {
        expect(motivo.trim().length).toBeGreaterThan(10);
        // O campo isento tem de existir mesmo no schema — uma isenção para um
        // campo removido é uma isenção morta.
        const [modelo, nomeCampo] = campo.split('.');
        expect(corpoDoModelo(modelo)).toMatch(
          new RegExp(`^\\s*${nomeCampo}\\s+Decimal`, 'm'),
        );
      }
    });
  });
});
