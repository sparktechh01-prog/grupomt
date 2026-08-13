import { api } from "./api";
import type { PaginatedResponse, SupplierListItem } from "./types";

export interface SupplierKpis {
  totalSuppliers: number;
  newThisMonth: number;
  totalCatalogItems: number;
  usedLast30Days: number;
}

export function getSupplierKpis() {
  return api.get<SupplierKpis>("/api/suppliers/kpis");
}

export function listSuppliers(params?: {
  search?: string;
  subcategory?: string;
  page?: number;
  limit?: number;
}) {
  return api.get<PaginatedResponse<SupplierListItem>>(
    "/api/suppliers",
    params as Record<string, string | number | boolean | undefined | null>,
  );
}

export function deleteSupplier(id: string) {
  return api.delete<void>(`/api/suppliers/${id}`);
}
