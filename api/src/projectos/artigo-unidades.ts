import { ArtigoUnidade } from '../generated/prisma/enums';

/**
 * Rótulo de exibição de cada unidade (§5.2: "un, ml, m2, m3, kg, vg, mês").
 * O enum Prisma usa `MES` porque identificadores de enum não aceitam
 * acento — este mapa é o único sítio onde o valor exibido volta a ter o
 * acento correcto.
 */
export const ARTIGO_UNIDADE_LABEL: Record<ArtigoUnidade, string> = {
  [ArtigoUnidade.UN]: 'un',
  [ArtigoUnidade.ML]: 'ml',
  [ArtigoUnidade.M2]: 'm²',
  [ArtigoUnidade.M3]: 'm³',
  [ArtigoUnidade.KG]: 'kg',
  [ArtigoUnidade.VG]: 'vg',
  [ArtigoUnidade.MES]: 'mês',
};
