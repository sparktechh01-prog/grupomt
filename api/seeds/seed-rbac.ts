import { PrismaClient } from '../src/generated/prisma/client';
import {
  ModuleKey,
  PermissionLevel,
  RoleLevel,
} from '../src/generated/prisma/enums';

/**
 * Catálogo de papéis (Mapa Funcional §3.3) e matriz de permissões (§23).
 *
 * Semeado como DADOS, não como código: §23 diz explicitamente que "a matriz é a
 * base de configuração inicial" e que cada atribuição pode ainda ser restringida
 * por âmbito e limite de aprovação. O grupo tem de a poder ajustar sem deploy.
 *
 * Idempotente: pode correr repetidamente. Faz upsert dos papéis do sistema e
 * repõe as suas permissões para o estado da matriz. Papéis criados pelo grupo
 * (system=false) nunca são tocados.
 */

// ── Os 16 papéis de §3.3 ────────────────────────────────────────────────────
// A ordem é a do documento. `level` vem da coluna NÍVEL.
export const PAPEIS = [
  [
    'ADMIN_GRUPO',
    'Administrador do Grupo',
    RoleLevel.GRUPO,
    'Configuração global, gestão de empresas, papéis e utilizadores. Vista consolidada total.',
  ],
  [
    'DIRECCAO_GERAL',
    'Direcção Geral',
    RoleLevel.GRUPO,
    'Vista consolidada, aprovação final de compras acima do limite e de alocações inter-empresas.',
  ],
  [
    'DIRECCAO_FINANCEIRA',
    'Direcção Financeira',
    RoleLevel.GRUPO,
    'Orçamentos, despesas, recebimentos, tesouraria e mapas de investimento das empresas atribuídas.',
  ],
  [
    'DIRECCAO_TECNICA',
    'Direcção Técnica',
    RoleLevel.EMPRESA,
    'Projectos, orçamentação, autos de medição, BAMs, especificações técnicas e repositório.',
  ],
  [
    'GESTOR_PROJECTO',
    'Gestor de Projecto',
    RoleLevel.EMPRESA,
    'Condução da obra atribuída, cronograma, equipas e aprovação de requisições.',
  ],
  [
    'ENGENHEIRO_OBRA',
    'Engenheiro de Obra',
    RoleLevel.PROJECTO,
    'Validação técnica de requisições, medições, submissão de BAMs e registo de progresso.',
  ],
  [
    'ORCAMENTISTA',
    'Orçamentista',
    RoleLevel.EMPRESA,
    'Mapas de quantidades, preços, revisão de requisições face ao planeado e propostas a concurso.',
  ],
  [
    'GESTOR_LOGISTICA',
    'Gestor de Logística',
    RoleLevel.EMPRESA,
    'Selecção de fornecedores, ordens de compra, guias de remessa e coordenação de transporte.',
  ],
  [
    'FIEL_ARMAZEM_CENTRAL',
    'Fiel de Armazém Central',
    RoleLevel.ARMAZEM,
    'Entradas, saídas e inventário do armazém central.',
  ],
  [
    'FIEL_ARMAZEM_OBRA',
    'Fiel de Armazém de Obra',
    RoleLevel.PROJECTO,
    'Recepção física, conferência, registo fotográfico e saídas para frentes de trabalho.',
  ],
  [
    'GESTOR_TRANSPORTES',
    'Gestor de Transportes',
    RoleLevel.EMPRESA,
    'Frota, viagens, combustível, manutenção, seguros e licenciamentos.',
  ],
  [
    'GESTOR_RH',
    'Gestor de RH',
    RoleLevel.EMPRESA,
    'Colaboradores, contratos, assiduidade, férias, folha salarial e documentos.',
  ],
  [
    'ENCARREGADO_OBRA',
    'Encarregado de Obra',
    RoleLevel.PROJECTO,
    'Registo de presenças da equipa em obra e reporte diário de progresso.',
  ],
  [
    'GESTOR_CONCURSOS',
    'Gestor de Concursos',
    RoleLevel.EMPRESA,
    'Oportunidades, checklists de requisitos, montagem e submissão de propostas.',
  ],
  [
    'CONTABILIDADE',
    'Contabilidade',
    RoleLevel.EMPRESA,
    'Consulta de documentos, exportações contabilísticas e conciliação.',
  ],
  [
    'CONSULTA',
    'Consulta',
    RoleLevel.EMPRESA,
    'Apenas leitura no âmbito atribuído. Usado para fiscalização externa e auditores.',
  ],
] as const satisfies readonly (readonly [string, string, RoleLevel, string])[];

// ── Matriz §23 ──────────────────────────────────────────────────────────────
// Uma coluna por papel, na ordem de COLUNAS abaixo. '.' = célula vazia = sem
// acesso. Escrita como texto alinhado para poder ser comparada linha a linha
// com a página 37-38 do PDF sem traduzir nada mentalmente.
//
// ATENÇÃO: a matriz do PDF tem 14 colunas para 16 papéis. Os dois Fiéis de
// Armazém partilham a coluna "Fiel Arm." (aplicamos a mesma linha aos dois,
// diferenciados depois pelo âmbito da atribuição: ARMAZENS vs PROJECTOS), e
// "Consulta" não tem coluna nenhuma — ver nota no fim deste ficheiro.
export const COLUNAS = [
  'ADMIN_GRUPO',
  'DIRECCAO_GERAL',
  'DIRECCAO_FINANCEIRA',
  'DIRECCAO_TECNICA',
  'GESTOR_PROJECTO',
  'ENGENHEIRO_OBRA',
  'ORCAMENTISTA',
  'GESTOR_LOGISTICA',
  'FIEL_ARMAZEM', // expande para FIEL_ARMAZEM_CENTRAL + FIEL_ARMAZEM_OBRA
  'GESTOR_TRANSPORTES',
  'GESTOR_RH',
  'ENCARREGADO_OBRA',
  'GESTOR_CONCURSOS',
  'CONTABILIDADE',
] as const;

//                                  Adm DGe DFi DTe GPr EOb Orc Log FAr Tra  RH Enc Con Cta
export const MATRIZ: Record<ModuleKey, string> = {
  [ModuleKey.CONFIGURACAO_EMPRESAS]:
    'T   C   .   .   .   .   .   .   .   .   .   .   .   .',
  [ModuleKey.UTILIZADORES_PERMISSOES]:
    'T   A   .   .   .   .   .   .   .   .   C   .   .   .',
  [ModuleKey.DASHBOARD_GRUPO]:
    'C   C   C   .   .   .   .   .   .   .   .   .   .   .',
  [ModuleKey.PROJECTOS]:
    'T   A   C   T   R   R   C   C   C   C   C   C   C   C',
  [ModuleKey.ORCAMENTOS_CRONOGRAMA]:
    'T   A   A   T   R   C   R   C   .   .   .   .   C   C',
  [ModuleKey.AUTOS_MEDICAO]:
    'T   A   C   A   R   R   R   .   .   .   .   .   .   C',
  [ModuleKey.RECEBIMENTOS]:
    'T   A   T   C   C   .   .   .   .   .   .   .   .   C',
  [ModuleKey.BAMS]: 'T   C   .   T   R   R   C   C   C   .   .   C   .   .',
  [ModuleKey.REQUISICOES]:
    'T   A   C   A   A   A   A   R   R   .   .   R   .   C',
  [ModuleKey.COMPRAS_FORNECEDORES]:
    'T   A   A   C   C   C   C   T   C   .   .   .   C   C',
  [ModuleKey.STOCK_ARMAZENS]:
    'T   C   C   C   C   C   C   R   T   C   .   C   .   C',
  [ModuleKey.APROVISIONAMENTO]:
    'T   C   C   T   R   R   C   R   C   C   .   .   .   .',
  [ModuleKey.SUBEMPREITEIROS]:
    'T   A   A   R   R   R   C   C   .   .   .   .   .   C',
  [ModuleKey.REPOSITORIO_TECNICO]:
    'T   C   C   T   R   R   R   R   C   C   C   C   R   C',
  [ModuleKey.RECURSOS_HUMANOS]:
    'T   C   C   .   C   .   .   .   .   .   T   .   .   C',
  [ModuleKey.FOLHA_SALARIAL]:
    'C   A   A   .   .   .   .   .   .   .   T   .   .   C',
  [ModuleKey.ASSIDUIDADE]:
    'T   C   C   C   A   C   .   .   .   .   T   R   .   C',
  [ModuleKey.FROTA_TRANSPORTES]:
    'T   C   C   C   R   C   .   R   C   T   .   .   .   C',
  [ModuleKey.CONCURSOS]:
    'T   A   C   R   C   .   R   .   .   .   .   .   T   .',
  [ModuleKey.DESPESAS_GERAIS]:
    'T   A   T   C   R   C   C   R   .   R   C   .   .   C',
  [ModuleKey.RELATORIOS_EXPORTACOES]:
    'T   C   C   C   C   C   C   C   C   C   C   .   C   C',
  [ModuleKey.REGISTO_AUDITORIA]:
    'C   C   .   .   .   .   .   .   .   .   .   .   .   .',
};

/** Expande uma coluna da matriz para as chaves de papel que ela representa. */
export function papeisDaColuna(coluna: string): string[] {
  if (coluna === 'FIEL_ARMAZEM')
    return ['FIEL_ARMAZEM_CENTRAL', 'FIEL_ARMAZEM_OBRA'];
  return [coluna];
}

/** Converte a matriz textual em pares (papelKey, módulo, nível). */
export function parseMatriz(): {
  papelKey: string;
  module: ModuleKey;
  level: PermissionLevel;
}[] {
  const out: { papelKey: string; module: ModuleKey; level: PermissionLevel }[] =
    [];

  for (const [module, linha] of Object.entries(MATRIZ) as [
    ModuleKey,
    string,
  ][]) {
    const celulas = linha.trim().split(/\s+/);
    if (celulas.length !== COLUNAS.length) {
      throw new Error(
        `Matriz §23 inconsistente em ${module}: ${celulas.length} células para ${COLUNAS.length} colunas.`,
      );
    }
    celulas.forEach((celula, i) => {
      if (celula === '.') return; // célula vazia = sem acesso
      if (!['C', 'R', 'A', 'T'].includes(celula)) {
        throw new Error(
          `Nível inválido '${celula}' em ${module}, coluna ${COLUNAS[i]}.`,
        );
      }
      for (const papelKey of papeisDaColuna(COLUNAS[i])) {
        out.push({ papelKey, module, level: celula as PermissionLevel });
      }
    });
  }
  return out;
}

export async function seedRbac(prisma: PrismaClient): Promise<void> {
  const entradas = parseMatriz();
  console.info(
    `[seed-rbac] ${PAPEIS.length} papéis, ${Object.keys(MATRIZ).length} módulos, ${entradas.length} permissões.`,
  );

  for (const [key, name, level, description] of PAPEIS) {
    await prisma.papel.upsert({
      where: { key },
      update: { name, level, description, system: true },
      create: { key, name, level, description, system: true },
    });
  }

  const papeis = await prisma.papel.findMany({ where: { system: true } });
  const idPorKey = new Map(papeis.map((p) => [p.key, p.id]));

  // Repõe as permissões dos papéis de sistema para o estado da matriz. Só
  // estes são tocados — papéis criados pelo grupo ficam intactos.
  await prisma.permissao.deleteMany({
    where: { papelId: { in: papeis.map((p) => p.id) } },
  });

  await prisma.permissao.createMany({
    data: entradas.map(({ papelKey, module, level }) => {
      const papelId = idPorKey.get(papelKey);
      if (!papelId)
        throw new Error(`Papel '${papelKey}' não existe no catálogo.`);
      return { papelId, module, level };
    }),
  });

  console.info('[seed-rbac] Matriz §23 aplicada.');

  // ── Nota sobre CONSULTA ───────────────────────────────────────────────────
  // §3.3 descreve o papel ("apenas leitura no âmbito atribuído, para
  // fiscalização externa e auditores") mas §23 não lhe dá coluna. Fica
  // deliberadamente SEM permissões: um papel vazio não concede nada, que é o
  // comportamento seguro. Inventar aqui uma linha de leitura seria decidir, sem
  // mandato, o que um auditor externo pode ver — ver questão em aberto no
  // API-IMPLEMENTATION-PLAN.md §9.
  const consulta = idPorKey.get('CONSULTA');
  if (consulta) {
    const n = await prisma.permissao.count({ where: { papelId: consulta } });
    if (n === 0) {
      console.warn(
        '[seed-rbac] Papel CONSULTA semeado sem permissões — §23 não lhe atribui linha. Requer decisão do Product Owner.',
      );
    }
  }
}

export default seedRbac;
