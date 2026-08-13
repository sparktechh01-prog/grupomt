"use client";

import {
  ArrowLeft,
  Building2,
  Layers,
  Mail,
  Package,
  Pencil,
  Phone,
  User,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { SUBCATEGORIES } from "../_components/SupplierForm";

// ── Tipos ─────────────────────────────────────────────────────────────────

/* Pagamentos de fornecedor não são registados no sistema — comentado para eventual uso futuro
type SupplyStatus = "REQUESTED" | "CONFIRMED" | "DELIVERED" | "PAID";
*/

type CatalogItem = {
  id: string;
  code: string | null;
  name: string;
  externalSubcategory: string | null;
  unit: string;
  baseCostMzn: number;
  basePriceMzn: number;
  active: boolean;
};

/* Payment type comentado — pagamentos de fornecedor não são registados no sistema
type Payment = {
  id: string;
  amountMzn: number;
  status: SupplyStatus;
  paidAt: string | null;
  reference: string | null;
  notes: string | null;
  createdAt: string;
  project: { id: string; name: string } | null;
};
*/

type Allocation = {
  id: string;
  quantity: number;
  startDate: string;
  endDate: string;
  catalogItem: { id: string; name: string; code: string | null };
  project: { id: string; name: string; code: string };
};

type SupplierDetail = {
  id: string;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  subcategories: string[];
  notes: string | null;
  createdAt: string;
  catalogItems: CatalogItem[];
  allocations: Allocation[];
  // payments: Payment[]; — não registados no sistema
};

// ── Helpers ───────────────────────────────────────────────────────────────

const fmtMZN = (v: number) =>
  new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    maximumFractionDigits: 0,
  }).format(v);

const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString("pt-MZ", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const subLabel = (s: string) =>
  SUBCATEGORIES.find((x) => x.value === s)?.label ?? s;

/* STATUS_CONFIG comentado — pagamentos de fornecedor não são registados no sistema
const STATUS_CONFIG: Record<SupplyStatus, { label: string; className: string }> = {
  REQUESTED: { label: "Solicitado", className: "bg-slate-100 text-slate-600" },
  CONFIRMED: { label: "Confirmado", className: "bg-blue-50 text-blue-700" },
  DELIVERED: { label: "Entregue",   className: "bg-amber-50 text-amber-700" },
  PAID:      { label: "Pago",       className: "bg-emerald-50 text-emerald-700" },
};
*/

// ── Página ────────────────────────────────────────────────────────────────

export default function SupplierDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [supplier, setSupplier] = useState<SupplierDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<SupplierDetail>(`/api/suppliers/${id}`)
      .then(setSupplier)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading)
    return (
      <div className="py-32 text-center text-sm text-slate-400">
        A carregar…
      </div>
    );
  if (error || !supplier) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-slate-400">
        <p className="text-sm">{error ?? "Fornecedor não encontrado."}</p>
        <button
          type="button"
          onClick={() => router.push("/admin/suppliers")}
          className="mt-4 text-sm text-primary hover:underline"
        >
          Voltar à lista
        </button>
      </div>
    );
  }

  // const payments = supplier.payments ?? []; — pagamentos não são registados no sistema
  const catalog = supplier.catalogItems ?? [];
  const allocations = supplier.allocations ?? [];
  // const totalPago    = payments.filter((p) => p.status === "PAID").reduce((s, p) => s + Number(p.amountMzn), 0);
  // const totalPendente = payments.filter((p) => p.status !== "PAID").reduce((s, p) => s + Number(p.amountMzn), 0);

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-4">
        <button
          type="button"
          onClick={() => router.push("/admin/suppliers")}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar aos fornecedores
        </button>
        <button
          type="button"
          onClick={() => router.push(`/admin/suppliers/${id}/edit`)}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <Pencil className="h-3.5 w-3.5" /> Editar
        </button>
      </div>

      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          {supplier.name}
        </h1>
        {supplier.email && (
          <p className="text-sm text-slate-400 mt-0.5">{supplier.email}</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* ── Coluna principal (2/3) ── */}
        <div className="col-span-2 space-y-6">
          {/* Produtos */}
          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-slate-100 px-6 py-4">
              <Package className="h-4 w-4 text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-900">
                Produtos e serviços
              </h2>
              <span className="ml-auto text-xs text-slate-400">
                {catalog.length} itens
              </span>
            </div>
            {catalog.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-slate-400">
                Nenhum produto registado para este fornecedor.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Código
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Nome
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Custo base
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Preço base
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Estado
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {catalog.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => router.push(`/admin/equipment/${item.id}`)}
                      className="hover:bg-slate-50/60 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-500">
                        {item.code ?? "—"}
                      </td>
                      <td className="px-6 py-3.5 font-medium text-slate-800">
                        {item.name}
                      </td>
                      <td className="px-6 py-3.5 text-right text-slate-600 tabular-nums">
                        {fmtMZN(Number(item.baseCostMzn))}
                      </td>
                      <td className="px-6 py-3.5 text-right font-medium text-slate-800 tabular-nums">
                        {fmtMZN(Number(item.basePriceMzn))}
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${item.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-400"}`}
                        >
                          {item.active ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Itens usados em projectos */}
          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-slate-100 px-6 py-4">
              <Layers className="h-4 w-4 text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-900">
                Itens usados em projectos
              </h2>
              <span className="ml-auto text-xs text-slate-400">
                {allocations.length} registos
              </span>
            </div>
            {allocations.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-slate-400">
                Nenhum item deste fornecedor alocado a projectos.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Projecto
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Item
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Qtd
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Início
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Fim
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allocations.map((a) => (
                    <tr
                      key={a.id}
                      onClick={() =>
                        router.push(`/admin/projects/${a.project.id}`)
                      }
                      className="hover:bg-slate-50/60 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-3.5">
                        <p className="font-medium text-slate-800">
                          {a.project.name}
                        </p>
                        <p className="text-xs text-slate-400 font-mono">
                          {a.project.code}
                        </p>
                      </td>
                      <td className="px-6 py-3.5">
                        <p className="text-slate-700">{a.catalogItem.name}</p>
                        {a.catalogItem.code && (
                          <p className="text-xs text-slate-400 font-mono">
                            {a.catalogItem.code}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-center font-medium text-slate-800 tabular-nums">
                        {a.quantity}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600 tabular-nums">
                        {fmtDate(a.startDate)}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600 tabular-nums">
                        {fmtDate(a.endDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Tabela de pagamentos comentada — pagamentos de fornecedor não são registados no sistema
          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-slate-100 px-6 py-4">
              <h2 className="text-sm font-semibold text-slate-900">Pagamentos</h2>
            </div>
            ...
          </div>
          */}
        </div>

        {/* ── Sidebar (1/3) ── */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-900">Dados</h2>
            </div>
            <div className="space-y-3">
              {supplier.contactName && (
                <div className="flex items-start gap-2.5">
                  <User className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" />
                  <div>
                    <p className="text-xs text-slate-400">Contacto</p>
                    <p className="text-sm text-slate-700">
                      {supplier.contactName}
                    </p>
                  </div>
                </div>
              )}
              {supplier.email && (
                <div className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" />
                  <div>
                    <p className="text-xs text-slate-400">Email</p>
                    <a
                      href={`mailto:${supplier.email}`}
                      className="text-sm text-primary hover:underline break-all"
                    >
                      {supplier.email}
                    </a>
                  </div>
                </div>
              )}
              {supplier.phone && (
                <div className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" />
                  <div>
                    <p className="text-xs text-slate-400">Telefone</p>
                    <p className="text-sm text-slate-700">{supplier.phone}</p>
                  </div>
                </div>
              )}
            </div>
            {supplier.subcategories.length > 0 && (
              <div>
                <p className="text-xs text-slate-400 mb-1.5">Categorias</p>
                <div className="flex flex-wrap gap-1">
                  {supplier.subcategories.map((s) => (
                    <span
                      key={s}
                      className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
                    >
                      {subLabel(s)}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {supplier.notes && (
              <div>
                <p className="text-xs text-slate-400 mb-1">Notas</p>
                <p className="text-sm text-slate-600 leading-snug">
                  {supplier.notes}
                </p>
              </div>
            )}
          </div>

          {/* Resumo financeiro comentado — pagamentos de fornecedor não são registados no sistema
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Resumo financeiro</h2>
            ...
          </div>
          */}
        </div>
      </div>
    </div>
  );
}
