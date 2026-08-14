import { readFileSync } from 'fs';
import { join } from 'path';
import {
  COMPANY_SCOPE_EXEMPTIONS,
  COMPANY_SCOPED_MODELS,
} from './company-scoped-models';

/**
 * Rede de segurança do isolamento §2.3.
 *
 * O ScopedPrismaService só filtra os modelos que estão em
 * COMPANY_SCOPED_MODELS. Um modelo novo com `companyId` que ninguém registe
 * ficaria sem filtro — exactamente a fuga entre sociedades que §2.3 proíbe, e
 * do tipo que passa despercebido numa revisão de código.
 *
 * Este teste lê o schema e falha se isso acontecer. É deliberadamente lido do
 * ficheiro em vez do DMMF: assim falha mesmo que o cliente gerado esteja
 * desactualizado.
 */
describe('Registo de modelos com âmbito de empresa', () => {
  const schema = readFileSync(
    join(__dirname, '..', '..', 'prisma', 'schema.prisma'),
    'utf-8',
  );

  /** Modelos declarados no schema que têm um campo escalar `companyId`. */
  function modelosComCompanyId(): string[] {
    const out: string[] = [];
    const re = /^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm;
    let m: RegExpExecArray | null;
    while ((m = re.exec(schema)) !== null) {
      const [, nome, corpo] = m;
      if (/^\s*companyId\s+\w/m.test(corpo)) out.push(nome);
    }
    return out;
  }

  it('encontra modelos no schema (o parser não silenciou)', () => {
    // Se o formato do schema mudar e o parser deixar de encontrar nada, este
    // ficheiro passaria a validar o vazio — o que seria pior que falhar.
    expect(modelosComCompanyId().length).toBeGreaterThan(0);
  });

  it('todo o modelo com companyId está registado ou tem isenção escrita', () => {
    const naoRegistados = modelosComCompanyId().filter(
      (m) => !COMPANY_SCOPED_MODELS.has(m) && !COMPANY_SCOPE_EXEMPTIONS.has(m),
    );

    expect({
      naoRegistados,
      dica: 'Acrescente o modelo a COMPANY_SCOPED_MODELS (src/common/company-scoped-models.ts) ou registe uma isenção justificada em COMPANY_SCOPE_EXEMPTIONS.',
    }).toEqual({
      naoRegistados: [],
      dica: expect.any(String) as unknown,
    });
  });

  it('não regista modelos que não existem no schema', () => {
    const todos = new Set<string>();
    const re = /^model\s+(\w+)\s*\{/gm;
    let m: RegExpExecArray | null;
    while ((m = re.exec(schema)) !== null) todos.add(m[1]);

    const fantasmas = [...COMPANY_SCOPED_MODELS].filter((n) => !todos.has(n));
    expect(fantasmas).toEqual([]);
  });

  it('todo o modelo registado tem mesmo companyId', () => {
    const comCampo = new Set(modelosComCompanyId());
    const semCampo = [...COMPANY_SCOPED_MODELS].filter((n) => !comCampo.has(n));
    expect(semCampo).toEqual([]);
  });

  it('nenhuma isenção existe sem motivo escrito', () => {
    for (const [modelo, motivo] of COMPANY_SCOPE_EXEMPTIONS) {
      expect({ modelo, motivo: motivo.trim().length }).toEqual({
        modelo,
        motivo: expect.any(Number) as unknown,
      });
      expect(motivo.trim().length).toBeGreaterThan(20);
    }
  });
});
