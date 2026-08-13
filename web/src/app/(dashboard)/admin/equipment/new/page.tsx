"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { listSettingItems } from "@/lib/settings-api";
import {
  CatalogForm,
  type CatalogFormData,
  type CatalogSearchItem,
  type SupplierOption,
} from "../_components/CatalogForm";

export default function NovoArtigoPage() {
  const router = useRouter();
  const [catalogItems, setCatalogItems] = useState<CatalogSearchItem[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [subcategoryItems, setSubcategoryItems] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<{ data: CatalogSearchItem[] }>("/api/catalog", {
        limit: 100,
        itemType: "SIMPLE",
      }),
      api.get<{ data: SupplierOption[] }>("/api/suppliers", { limit: 100 }),
      listSettingItems("SUPPLIER_SUBCATEGORY"),
    ])
      .then(([catRes, suppRes, subcatRes]) => {
        setCatalogItems(catRes.data);
        setSuppliers(suppRes.data);
        setSubcategoryItems(subcatRes.map((s) => s.label));
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(data: CatalogFormData) {
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.post<{ id: string }>("/api/catalog", {
        code: data.code || undefined,
        name: data.name,
        description: data.description || undefined,
        ownership: data.ownership || undefined,
        itemType: data.itemType,
        externalSubcategory: data.externalSubcategory || undefined,
        supplierId: data.supplierId || undefined,
        baseCostMzn: data.baseCostMzn ? Number(data.baseCostMzn) : undefined,
        basePriceMzn: data.basePriceMzn ? Number(data.basePriceMzn) : undefined,
        unit: data.unit,
        totalQuantity: data.totalQuantity
          ? Number(data.totalQuantity)
          : undefined,
        active: data.active,
      });

      if (data.itemType === "BUNDLE" && data.bundleChildren.length > 0) {
        await api.put(`/api/catalog/${created.id}/bundle-items`, {
          items: data.bundleChildren.map((c) => ({
            itemId: c.itemId,
            quantity: c.quantity,
          })),
        });
      }

      router.push(`/admin/equipment/${created.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao criar artigo.");
      setSubmitting(false);
    }
  }

  return (
    <>
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <CatalogForm
        mode="create"
        allCatalogItems={catalogItems}
        allSuppliers={suppliers}
        subcategoryItems={subcategoryItems}
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => router.push("/admin/equipment")}
      />
    </>
  );
}
