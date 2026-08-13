"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  CatalogForm,
  type CatalogFormData,
  type CatalogSearchItem,
  type SupplierOption,
} from "../../_components/CatalogForm";

type CatalogItemDetail = {
  id: string;
  code: string | null;
  name: string;
  description: string | null;
  ownership: "INTERNAL" | "EXTERNAL";
  itemType: "SIMPLE" | "BUNDLE";
  externalSubcategory: string | null;
  supplierId: string | null;
  baseCostMzn: number | null;
  basePriceMzn: number | null;
  unit: string;
  totalQuantity: number | null;
  active: boolean;
  bundleChildren: Array<{
    id: string;
    quantity: number;
    item: { id: string; name: string; unit: string };
  }>;
};

export default function EditarArtigoPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [initial, setInitial] = useState<Partial<CatalogFormData> | null>(null);
  const [catalogItems, setCatalogItems] = useState<CatalogSearchItem[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<CatalogItemDetail>(`/api/catalog/${id}`),
      api.get<{ data: CatalogSearchItem[] }>("/api/catalog", {
        limit: 100,
        itemType: "SIMPLE",
      }),
      api.get<{ data: SupplierOption[] }>("/api/suppliers", { limit: 100 }),
    ])
      .then(([item, catRes, suppRes]) => {
        setCatalogItems(catRes.data);
        setSuppliers(suppRes.data);
        setInitial({
          code: item.code ?? "",
          name: item.name,
          description: item.description ?? "",
          ownership: item.ownership,
          itemType: item.itemType,
          externalSubcategory: (item.externalSubcategory ??
            "") as CatalogFormData["externalSubcategory"],
          supplierId: item.supplierId ?? "",
          baseCostMzn: item.baseCostMzn != null ? String(item.baseCostMzn) : "",
          basePriceMzn:
            item.basePriceMzn != null ? String(item.basePriceMzn) : "",
          unit: item.unit,
          totalQuantity:
            item.totalQuantity != null ? String(item.totalQuantity) : "",
          active: item.active,
          bundleChildren: item.bundleChildren.map((c) => ({
            itemId: c.item.id,
            itemName: c.item.name,
            itemCode: null,
            quantity: c.quantity,
          })),
        });
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit(data: CatalogFormData) {
    setSubmitting(true);
    setError(null);
    try {
      await api.patch(`/api/catalog/${id}`, {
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

      if (data.itemType === "BUNDLE") {
        await api.put(`/api/catalog/${id}/bundle-items`, {
          items: data.bundleChildren.map((c) => ({
            itemId: c.itemId,
            quantity: c.quantity,
          })),
        });
      }

      router.push(`/admin/equipment/${id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao guardar alterações.");
      setSubmitting(false);
    }
  }

  if (loading)
    return (
      <div className="py-32 text-center text-sm text-slate-400">
        A carregar…
      </div>
    );
  if (error && !initial) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-slate-400">
        <p className="text-sm">{error}</p>
        <button
          type="button"
          onClick={() => router.push("/admin/equipment")}
          className="mt-4 text-sm text-primary hover:underline"
        >
          Voltar ao catálogo
        </button>
      </div>
    );
  }

  return (
    <>
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <CatalogForm
        mode="edit"
        initialData={initial ?? {}}
        allCatalogItems={catalogItems}
        allSuppliers={suppliers}
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => router.push(`/admin/equipment/${id}`)}
      />
    </>
  );
}
