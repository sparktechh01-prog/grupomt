/**
 * Envelope de paginação partilhado por toda a API (plano de implementação
 * §3.6). Colecções limitadas (utilizadores, notificações, ...) usam
 * `page`/`limit`; colecções que podem crescer sem tecto (movimentos de stock,
 * assiduidade, auditoria — fases A4+) usam cursor — ver `PaginatedCursor`.
 */
export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

/**
 * Constrói o envelope a partir de uma página já obtida (`data`) e da
 * contagem total da colecção — a divisão evita repetir o cálculo de
 * `hasMore` em cada serviço, e mais importante, evita que ele seja calculado
 * de forma inconsistente entre módulos.
 */
export function paginate<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
): Paginated<T> {
  return {
    data,
    meta: { total, page, limit, hasMore: page * limit < total },
  };
}
