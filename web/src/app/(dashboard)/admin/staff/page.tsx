"use client";

import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AlertModal } from "@/components/ui/alert-modal";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { deleteStaff, listStaff } from "@/lib/staff-api";
import type { StaffEmploymentType, StaffListItem } from "@/lib/types";

// ── Constantes ─────────────────────────────────────────────────────────────

const POR_PAGINA = 10;

const fmtMZN = (v: number) =>
  new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    maximumFractionDigits: 0,
  }).format(v);

const EMPLOYMENT_LABEL: Record<StaffEmploymentType, string> = {
  EMPLOYEE: "Funcionário",
  FREELANCER: "Freelancer",
};

const EMPLOYMENT_CLASS: Record<StaffEmploymentType, string> = {
  EMPLOYEE: "bg-blue-50 text-blue-700",
  FREELANCER: "bg-amber-50 text-amber-700",
};

// ── Página ─────────────────────────────────────────────────────────────────

type FilterType = StaffEmploymentType | "TODOS";
type FilterActive = "TODOS" | "ACTIVO" | "INACTIVO";

export default function StaffPage() {
  const router = useRouter();

  const [staff, setStaff] = useState<StaffListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pesquisa, setPesquisa] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<FilterType>("TODOS");
  const [filtroActivo, setFiltroActivo] = useState<FilterActive>("ACTIVO");
  const [pagina, setPagina] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [alertMsg, setAlertMsg] = useState<string | null>(null);

  const fetchData = useCallback(() => {
    setLoading(true);
    setError(null);
    listStaff({
      search: pesquisa || undefined,
      employmentType: filtroTipo !== "TODOS" ? filtroTipo : undefined,
      active:
        filtroActivo === "ACTIVO"
          ? true
          : filtroActivo === "INACTIVO"
            ? false
            : undefined,
      page: pagina,
      limit: POR_PAGINA,
    })
      .then((res) => {
        setStaff(res.data);
        setTotal(res.total);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [pesquisa, filtroTipo, filtroActivo, pagina]);

  useEffect(() => {
    const t = setTimeout(fetchData, pesquisa ? 300 : 0);
    return () => clearTimeout(t);
  }, [fetchData, pesquisa]);

  function mudarFiltro<T>(setter: (v: T) => void, val: T) {
    setter(val);
    setPagina(1);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteStaff(deleteTarget);
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      setDeleteTarget(null);
      setAlertMsg(
        err instanceof Error
          ? err.message
          : "Erro ao desactivar membro de staff.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  return (
    <div className="space-y-5">
      {/* Filtros + botão */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={pesquisa}
            onChange={(e) => mudarFiltro(setPesquisa, e.target.value)}
            placeholder="Pesquisar por nome, função ou email…"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
          />
        </div>
        <select
          value={filtroTipo}
          onChange={(e) =>
            mudarFiltro(setFiltroTipo, e.target.value as FilterType)
          }
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        >
          <option value="TODOS">Todos os vínculos</option>
          <option value="EMPLOYEE">Funcionários</option>
          <option value="FREELANCER">Freelancers</option>
        </select>
        <select
          value={filtroActivo}
          onChange={(e) =>
            mudarFiltro(setFiltroActivo, e.target.value as FilterActive)
          }
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        >
          <option value="TODOS">Todos os estados</option>
          <option value="ACTIVO">Activos</option>
          <option value="INACTIVO">Inactivos</option>
        </select>
        <button
          type="button"
          onClick={() => router.push("/admin/staff/new")}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" /> Novo colaborador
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
                FUNÇÃO
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                VÍNCULO
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                CONTACTO
              </th>
              <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                CUSTO DIÁRIO
              </th>
              <th className="px-5 py-3.5 text-center text-xs font-semibold uppercase tracking-wide text-slate-400">
                ESTADO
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
                  colSpan={7}
                  className="px-5 py-16 text-center text-sm text-slate-400"
                >
                  A carregar…
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-5 py-16 text-center text-sm text-red-500"
                >
                  {error}
                </td>
              </tr>
            ) : staff.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-5 py-16 text-center text-sm text-slate-400"
                >
                  Nenhum colaborador encontrado.
                </td>
              </tr>
            ) : (
              staff.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => router.push(`/admin/staff/${s.id}`)}
                  className="hover:bg-slate-50/60 cursor-pointer transition-colors"
                >
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-800">{s.fullName}</p>
                    {s.availability && (
                      <p className="text-xs text-slate-400 mt-0.5">
                        {s.availability}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-4 text-slate-600">{s.role}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${EMPLOYMENT_CLASS[s.employmentType]}`}
                    >
                      {EMPLOYMENT_LABEL[s.employmentType]}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-slate-600">
                      {s.user?.email ?? (
                        <span className="text-slate-300">—</span>
                      )}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-right font-medium text-slate-800 tabular-nums">
                    {fmtMZN(Number(s.dailyCostMzn))}
                  </td>
                  <td className="px-5 py-4 text-center">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                        s.active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-400"
                      }`}
                    >
                      {s.active ? "Activo" : "Inactivo"}
                    </span>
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
                          router.push(`/admin/staff/${s.id}`);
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
                          router.push(`/admin/staff/${s.id}/edit`);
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
        title="Eliminar colaborador"
        message="Esta acção é irreversível. Tem a certeza que pretende eliminar este colaborador?"
        confirmLabel="Eliminar"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
