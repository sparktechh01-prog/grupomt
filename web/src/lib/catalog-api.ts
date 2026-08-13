import { api } from "./api";
import type { CatalogItem, CatalogListItem, PaginatedResponse } from "./types";

export function listCatalogItems(search?: string, limit = 50) {
  return api.get<PaginatedResponse<CatalogItem>>("/api/catalog", {
    search,
    limit,
  });
}

export function listCatalogPage(params?: {
  search?: string;
  ownership?: string;
  itemType?: string;
  active?: boolean;
  page?: number;
  limit?: number;
}) {
  return api.get<PaginatedResponse<CatalogListItem>>(
    "/api/catalog",
    params as Record<string, string | number | boolean | undefined | null>,
  );
}

export function deleteCatalogItem(id: string) {
  return api.delete<void>(`/api/catalog/${id}`);
}
