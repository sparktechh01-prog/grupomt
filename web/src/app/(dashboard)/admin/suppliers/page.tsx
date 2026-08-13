"use client";

import {
  Building2,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  Package,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AlertModal } from "@/components/ui/alert-modal";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { KpiCard } from "@/components/ui/kpi-card";
import {
  deleteSupplier,
  getSupplierKpis,
  listSuppliers,
  type SupplierKpis,
} from "@/lib/suppliers-api";
import type { SupplierListItem } from "@/lib/types";
import { SUBCATEGORIES, type Subcategory } from "./_components/SupplierForm";

function fmtMzn(v: number) {
  return new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(v);
}

const POR_PAGINA = 10;

const subLabel = (s: string) =>
  SUBCATEGORIES.find((x) => x.value === s)?.label ?? s;

export default function FornecedoresPage() {
  const router = useRouter();

  const [suppliers, setSuppliers] = useState<SupplierListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pesquisa, setPesquisa] = useState("");
  const [filtroSub, setFiltroSub] = useState<Subcategory | "TODAS">("TODAS");
  const [pagina, setPagina] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [alertMsg, setAlertMsg] = useState<string | null>(null);
  const [kpis, setKpis] = useState<SupplierKpis | null>(null);

  useEffect(() => {
    getSupplierKpis()
      .then(setKpis)
      .catch(() => {});
  }, []);

  const fetchData = useCallback(() => {
    setLoading(true);
    setError(null);
    listSuppliers({
      search: pesquisa || undefined,
      subcategory: filtroSub !== "TODAS" ? filtroSub : undefined,
      page: pagina,
      limit: POR_PAGINA,
    })
      .then((res) => {
        setSuppliers(res.data);
        setTotal(res.total);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [pesquisa, filtroSub, pagina]);

  useEffect(() => {
    const t = setTimeout(fetchData, pesquisa ? 300 : 0);
    return () => clearTimeout(t);
  }, [fetchData, pesquisa]);

  function mudarFiltro(fn: () => void) {
    fn();
    setPagina(1);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSupplier(deleteTarget);
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      setDeleteTarget(null);
      setAlertMsg(
        err instanceof Error ? err.message : "Erro ao eliminar fornecedor.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Total de fornecedores"
          value={kpis ? kpis.totalSuppliers : "—"}
          sub="Registados na plataforma"
          icon={<Building2 className="h-4 w-4" />}
          accent="bg-blue-50 text-blue-600"
          loading={!kpis}
        />
        <KpiCard
          label="Novos este mês"
          value={kpis ? kpis.newThisMonth : "—"}
          sub={
            "Adicionados em " +
            new Date().toLocaleDateString("pt-MZ", { month: "long" })
          }
          icon={<Sparkles className="h-4 w-4" />}
          accent="bg-violet-50 text-violet-600"
          loading={!kpis}
        />
        <KpiCard
          label="Itens no catálogo"
          value={kpis ? kpis.totalCatalogItems : "—"}
          sub="Produtos e serviços registados"
          icon={<Package className="h-4 w-4" />}
          accent="bg-emerald-50 text-emerald-600"
          loading={!kpis}
        />
        <KpiCard
          label="Usados (30 dias)"
          value={kpis ? kpis.usedLast30Days : "—"}
          sub="Com itens alocados a projectos"
          icon={<CalendarCheck className="h-4 w-4" />}
          accent="bg-amber-50 text-amber-600"
          loading={!kpis}
        />
      </div>

      {/* Filtros + botão */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={pesquisa}
            onChange={(e) => mudarFiltro(() => setPesquisa(e.target.value))}
            placeholder="Pesquisar por nome, contacto ou email…"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
          />
        </div>
        <select
          value={filtroSub}
          onChange={(e) =>
            mudarFiltro(() =>
              setFiltroSub(e.target.value as Subcategory | "TODAS"),
            )
          }
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        >
          <option value="TODAS">Todas as categorias</option>
          {SUBCATEGORIES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => router.push("/admin/suppliers/new")}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" /> Novo fornecedor
        </button>
      </div>

      {/* Tabela */}
      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                NOME
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                CONTACTO
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                EMAIL
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                TELEFONE
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                CATEGORIAS
              </th>
              <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                ACÇÕES
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-5 py-16 text-center text-sm text-slate-400"
                >
                  A carregar…
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-5 py-16 text-center text-sm text-red-500"
                >
                  {error}
                </td>
              </tr>
            ) : suppliers.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-5 py-16 text-center text-sm text-slate-400"
                >
                  Nenhum fornecedor encontrado.
                </td>
              </tr>
            ) : (
              suppliers.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => router.push(`/admin/suppliers/${s.id}`)}
                  className="hover:bg-slate-50/60 cursor-pointer transition-colors"
                >
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-800">{s.name}</p>
                    {s.notes && (
                      <p className="text-xs text-slate-400 mt-0.5 leading-tight line-clamp-1">
                        {s.notes}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {s.contactName ?? <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {s.email ?? <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {s.phone ?? <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1">
                      {s.subcategories.length > 0 ? (
                        s.subcategories.map((sub) => (
                          <span
                            key={sub}
                            className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
                          >
                            {subLabel(sub)}
                          </span>
                        ))
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </div>
                  </td>
                  <td
                    className="px-3 py-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/admin/suppliers/${s.id}`);
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                        aria-label="Ver"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/admin/suppliers/${s.id}/edit`);
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                        aria-label="Editar"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(s.id);
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                        aria-label="Eliminar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Paginação */}
      {totalPaginas > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-500">
          <span>
            {(pagina - 1) * POR_PAGINA + 1}–
            {Math.min(pagina * POR_PAGINA, total)} de {total}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPagina((p) => Math.max(1, p - 1))}
              disabled={pagina === 1}
              className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2">
              {pagina} / {totalPaginas}
            </span>
            <button
              type="button"
              onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
              disabled={pagina === totalPaginas}
              className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <AlertModal
        open={!!alertMsg}
        message={alertMsg ?? ""}
        onClose={() => setAlertMsg(null)}
      />

      <ConfirmModal
        open={!!deleteTarget}
        title="Eliminar fornecedor"
        message="Esta acção é irreversível. Tem a certeza que pretende eliminar este fornecedor?"
        confirmLabel="Eliminar"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
