import { api } from "./api";
import type { Tag } from "./types";

export interface CompanySettings {
  id: string;
  lowConversionThreshold: number;
  preproductionMealCostPerDayMzn: string; // Decimal serialized as string
  preproductionTransportCostPerDayMzn: string; // Decimal serialized as string
}

export function getCompanySettings() {
  return api.get<CompanySettings>("/api/settings/company");
}

export function updateCompanySettings(data: {
  lowConversionThreshold?: number;
  preproductionMealCostPerDayMzn?: number;
  preproductionTransportCostPerDayMzn?: number;
}) {
  return api.patch<CompanySettings>("/api/settings/company", data);
}

// ── Setting list items ─────────────────────────────────────────────────────

export type SettingCategory =
  | "SUPPLIER_SUBCATEGORY"
  | "EVENT_TYPE"
  | "DEFAULT_CONDITION"
  | "LEAD_SOURCE"
  | "ORDER_CATEGORY"
  | "ORDER_REQUIREMENT_ITEM"
  | "TECHNICAL_REQUIREMENT_ITEM"
  | "REJECTION_REASON"
  | "DOCUMENT_CATEGORY";

export interface SettingListItem {
  id: string;
  category: SettingCategory;
  label: string;
  sortOrder: number;
  required?: boolean;
  createdAt: string;
}

export function listSettingItems(category: SettingCategory) {
  return api.get<SettingListItem[]>("/api/settings/list-items", { category });
}

export function createSettingItem(
  category: SettingCategory,
  label: string,
  required?: boolean,
) {
  return api.post<SettingListItem>("/api/settings/list-items", {
    category,
    label,
    required,
  });
}

export function deleteSettingItem(id: string) {
  return api.delete<void>(`/api/settings/list-items/${id}`);
}

// ── Tags ───────────────────────────────────────────────────────────────────

export function listTags() {
  return api.get<Tag[]>("/api/settings/tags");
}

export function createTag(name: string) {
  return api.post<Tag>("/api/settings/tags", { name });
}

export function deleteTag(id: string) {
  return api.delete<void>(`/api/settings/tags/${id}`);
}
