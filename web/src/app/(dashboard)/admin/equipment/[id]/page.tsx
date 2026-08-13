"use client";

import { ArrowLeft, Box, Layers, Pencil, Truck } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

// ── Tipos ─────────────────────────────────────────────────────────────────

type BundleChild = {
  id: string;
  quantity: number;
  item: { id: string; name: string; unit: string };
};

type CatalogItemDetail = {
  id: string;
  code: string | null;
  name: string;
  description: string | null;
  ownership: "INTERNAL" | "EXTERNAL";
  itemType: "SIMPLE" | "BUNDLE";
  externalSubcategory: string | null;
  unit: string;
  baseCostMzn: number | null;
  basePriceMzn: number | null;
  totalQuantity: number | null;
  active: boolean;
  supplier: { id: string; name: string } | null;
  bundleChildren: BundleChild[];
};

// ── Helpers ───────────────────────────────────────────────────────────────

const fmtMZN = (v: number) =>
  new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    maximumFractionDigits: 0,
  }).format(v);

const SUBCATEGORY_LABEL: Record<string, string> = {
  LOGISTICS: "Logística",
  AV: "Audiovisual",
  DECORATION: "Decoração",
  CATERING: "Catering",
  GRAPHICS: "Gráficos",
};

// ── Página ────────────────────────────────────────────────────────────────

export default function CatalogItemDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [item, setItem] = useState<CatalogItemDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<CatalogItemDetail>(`/api/catalog/${id}`)
      .then(setItem)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading)
    return (
      <div className="py-32 text-center text-sm text-slate-400">
        A carregar…
      </div>
    );
  if (error || !item) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-slate-400">
        <p className="text-sm">{error ?? "Artigo não encontrado."}</p>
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

  const cost = item.baseCostMzn != null ? Number(item.baseCostMzn) : null;
  const price = item.basePriceMzn != null ? Number(item.basePriceMzn) : null;
  const margin =
    cost != null && price != null && price > 0
      ? (((price - cost) / price) * 100).toFixed(1)
      : null;

  const isBundle = item.itemType === "BUNDLE";
  const isExternal = item.ownership === "EXTERNAL";
  const isInternal = item.ownership === "INTERNAL";

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-4">
        <button
          type="button"
          onClick={() => router.push("/admin/equipment")}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar ao catálogo
        </button>
        <button
          type="button"
          onClick={() => router.push(`/admin/equipment/${id}/edit`)}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <Pencil className="h-3.5 w-3.5" /> Editar
        </button>
      </div>

      <div className="flex items-start gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-semibold text-slate-900">
              {item.name}
            </h1>
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                isInternal
                  ? "bg-blue-50 text-blue-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {isInternal ? "Interno" : "Externo"}
            </span>
            {isBundle && (
              <span className="inline-flex rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-medium text-purple-600">
                Bundle
              </span>
            )}
            {!item.active && (
              <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-400">
                Inactivo
              </span>
            )}
          </div>
          {item.code && (
            <p className="text-sm text-slate-400 font-mono mt-0.5">
              {item.code}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* ── Coluna principal (2/3) ── */}
        <div className="col-span-2 space-y-6">
          {/* Descrição */}
          {item.description && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
              <p className="text-sm text-slate-600 leading-relaxed">
                {item.description}
              </p>
            </div>
          )}

          {/* Bundle — composição */}
          {isBundle && (
            <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
              <div className="flex items-center gap-2.5 border-b border-slate-100 px-6 py-4">
                <Layers className="h-4 w-4 text-slate-400" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Composição do pacote
                </h2>
                <span className="ml-auto text-xs text-slate-400">
                  {item.bundleChildren.length} artigos
                </span>
              </div>
              {item.bundleChildren.length === 0 ? (
                <p className="px-6 py-10 text-center text-sm text-slate-400">
                  Nenhum artigo neste bundle.
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Artigo
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Unidade
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Quantidade
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {item.bundleChildren.map((child) => (
                      <tr
                        key={child.id}
                        onClick={() =>
                          router.push(`/admin/equipment/${child.item.id}`)
                        }
                        className="hover:bg-slate-50/60 cursor-pointer transition-colors"
                      >
                        <td className="px-6 py-3.5 font-medium text-slate-800">
                          {child.item.name}
                        </td>
                        <td className="px-6 py-3.5 text-slate-500 text-xs">
                          {child.item.unit}
                        </td>
                        <td className="px-6 py-3.5 text-right font-medium text-slate-700">
                          {child.quantity}×
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Interno — stock e KPIs */}
          {isInternal && (
            <div className="grid grid-cols-3 gap-4">
              {[
                {
                  label: "Stock total",
                  value:
                    item.totalQuantity != null
                      ? `${item.totalQuantity} un`
                      : "Ilimitado",
                },
                { label: "Custo", value: cost != null ? fmtMZN(cost) : "—" },
                {
                  label: "Preço de venda",
                  value: price != null ? fmtMZN(price) : "—",
                },
              ].map((k) => (
                <div
                  key={k.label}
                  className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4"
                >
                  <p className="text-xs text-slate-400 uppercase tracking-wide">
                    {k.label}
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900">
                    {k.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Externo — KPIs */}
          {isExternal && (
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Custo", value: cost != null ? fmtMZN(cost) : "—" },
                {
                  label: "Preço de venda",
                  value: price != null ? fmtMZN(price) : "—",
                },
              ].map((k) => (
                <div
                  key={k.label}
                  className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4"
                >
                  <p className="text-xs text-slate-400 uppercase tracking-wide">
                    {k.label}
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900">
                    {k.value}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Sidebar (1/3) ── */}
        <div className="space-y-4">
          {/* Detalhes */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Box className="h-4 w-4 text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-900">Detalhes</h2>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Unidade</span>
                <span className="font-medium text-slate-700">{item.unit}</span>
              </div>
              {margin !== null && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Margem</span>
                  <span
                    className={`font-semibold ${Number(margin) >= 50 ? "text-emerald-600" : Number(margin) >= 35 ? "text-amber-600" : "text-slate-700"}`}
                  >
                    {margin}%
                  </span>
                </div>
              )}
              {item.externalSubcategory && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Subcategoria</span>
                  <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    {SUBCATEGORY_LABEL[item.externalSubcategory] ??
                      item.externalSubcategory}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Fornecedor (só EXTERNAL) */}
          {isExternal && item.supplier && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-slate-400" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Fornecedor
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  router.push(`/admin/suppliers/${item.supplier!.id}`)
                }
                className="text-sm text-primary hover:underline text-left"
              >
                {item.supplier.name}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
