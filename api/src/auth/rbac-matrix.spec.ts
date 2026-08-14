jest.mock('../generated/prisma/client', () => ({
  ...jest.requireActual<object>('../generated/prisma/client'),
  PrismaClient: jest.fn(),
}));

import {
  COLUNAS,
  MATRIZ,
  PAPEIS,
  parseMatriz,
  papeisDaColuna,
} from '../../seeds/seed-rbac';
import { ModuleKey } from '../generated/prisma/enums';

/**
 * A matriz §23 é configuração de segurança: uma célula trocada dá acesso a
 * quem não devia ter. Estes testes prendem-na à especificação.
 */
describe('Matriz de permissões §23', () => {
  it('cobre os 22 módulos da matriz', () => {
    expect(Object.keys(MATRIZ)).toHaveLength(22);
    // Todos os valores do enum têm linha — sem módulo esquecido.
    for (const key of Object.values(ModuleKey)) {
      expect(MATRIZ[key]).toBeDefined();
    }
  });

  it('define os 16 papéis de §3.3', () => {
    expect(PAPEIS).toHaveLength(16);
    const keys = PAPEIS.map(([k]) => k);
    expect(new Set(keys).size).toBe(16);
  });

  it('cada linha tem exactamente uma célula por coluna', () => {
    for (const [module, linha] of Object.entries(MATRIZ)) {
      expect({ module, n: linha.trim().split(/\s+/).length }).toEqual({
        module,
        n: COLUNAS.length,
      });
    }
  });

  it('só aceita níveis C/R/A/T ou célula vazia', () => {
    for (const linha of Object.values(MATRIZ)) {
      for (const celula of linha.trim().split(/\s+/)) {
        expect(['C', 'R', 'A', 'T', '.']).toContain(celula);
      }
    }
  });

  it('a coluna partilhada "Fiel Arm." expande para os dois fiéis', () => {
    expect(papeisDaColuna('FIEL_ARMAZEM')).toEqual([
      'FIEL_ARMAZEM_CENTRAL',
      'FIEL_ARMAZEM_OBRA',
    ]);
    expect(papeisDaColuna('ORCAMENTISTA')).toEqual(['ORCAMENTISTA']);
  });

  it('toda a permissão gerada aponta para um papel do catálogo', () => {
    const conhecidos = new Set<string>(PAPEIS.map(([k]) => k));
    for (const { papelKey } of parseMatriz()) {
      expect(conhecidos.has(papelKey)).toBe(true);
    }
  });

  // Âncoras verificadas contra as páginas 37-38 do PDF. Se alguma destas
  // falhar, ou a matriz foi mal transcrita ou a especificação mudou.
  it.each([
    ['ADMIN_GRUPO', ModuleKey.CONFIGURACAO_EMPRESAS, 'T'],
    ['DIRECCAO_GERAL', ModuleKey.CONFIGURACAO_EMPRESAS, 'C'],
    ['DIRECCAO_TECNICA', ModuleKey.BAMS, 'T'],
    ['ORCAMENTISTA', ModuleKey.REQUISICOES, 'A'],
    ['GESTOR_LOGISTICA', ModuleKey.COMPRAS_FORNECEDORES, 'T'],
    ['FIEL_ARMAZEM_CENTRAL', ModuleKey.STOCK_ARMAZENS, 'T'],
    ['FIEL_ARMAZEM_OBRA', ModuleKey.STOCK_ARMAZENS, 'T'],
    ['GESTOR_RH', ModuleKey.FOLHA_SALARIAL, 'T'],
    ['GESTOR_CONCURSOS', ModuleKey.CONCURSOS, 'T'],
    ['ENCARREGADO_OBRA', ModuleKey.ASSIDUIDADE, 'R'],
  ])('%s tem %s = %s', (papelKey, module, level) => {
    const hit = parseMatriz().find(
      (e) => e.papelKey === papelKey && e.module === module,
    );
    expect(hit?.level).toBe(level);
  });

  // Ausências que também são regras: a célula vazia é "sem acesso".
  it.each([
    ['DIRECCAO_FINANCEIRA', ModuleKey.BAMS],
    ['ENCARREGADO_OBRA', ModuleKey.RECEBIMENTOS],
    ['GESTOR_TRANSPORTES', ModuleKey.AUTOS_MEDICAO],
    ['CONTABILIDADE', ModuleKey.CONFIGURACAO_EMPRESAS],
  ])('%s não tem acesso a %s', (papelKey, module) => {
    const hit = parseMatriz().find(
      (e) => e.papelKey === papelKey && e.module === module,
    );
    expect(hit).toBeUndefined();
  });

  it('CONSULTA fica sem permissões — §23 não lhe dá coluna', () => {
    expect(parseMatriz().filter((e) => e.papelKey === 'CONSULTA')).toHaveLength(
      0,
    );
  });
});
