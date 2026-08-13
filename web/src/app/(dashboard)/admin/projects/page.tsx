"use client";

import { ChevronLeft, ChevronRight, Search, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LIFECYCLE_COLOR,
  LIFECYCLE_LABEL,
  listProjects,
  type ProjectCategory,
  type ProjectLifecycleStatus,
  type ProjectListItem,
} from "@/lib/projects-api";

const POR_PAGINA = 15;

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso)
    .toLocaleDateString("pt-MZ", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(".", "");
}

function fmtMzn(val: number | string | null | undefined) {
  if (val === null || val === undefined) return "—";
  return new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    minimumFractionDigits: 0,
  }).format(Number(val));
}

export default function ProjectsPage() {
  const router = useRouter();
  const [pesquisa, setPesquisa] = useState("");
  const [pesquisaDebounced, setPesquisaDebounced] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<
    ProjectLifecycleStatus | "TODOS"
  >("TODOS");
  const [filtroCategoria, setFiltroCategoria] = useState<
    ProjectCategory | "TODAS"
  >("TODAS");
  const [pagina, setPagina] = useState(1);

  const [projects, setProjects] = useState<ProjectListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setPesquisaDebounced(pesquisa), 300);
    return () => clearTimeout(t);
  }, [pesquisa]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listProjects({
      lifecycleStatus: filtroStatus === "TODOS" ? undefined : filtroStatus,
      category: filtroCategoria === "TODAS" ? undefined : filtroCategoria,
      search: pesquisaDebounced || undefined,
      page: pagina,
      limit: POR_PAGINA,
    })
      .then((res) => {
        if (cancelled) return;
        setProjects(res.data);
        setTotal(res.total);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Erro ao carregar projectos.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filtroStatus, filtroCategoria, pesquisaDebounced, pagina]);

  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  return (
    <div className="space-y-5">
      {/* Filtros */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
          <input
            value={pesquisa}
            onChange={(e) => {
              setPesquisa(e.target.value);
              setPagina(1);
            }}
            placeholder="Pesquisar código, nome ou cliente…"
            className="h-10 w-full pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
          />
        </div>

        <select
          value={filtroStatus}
          onChange={(e) => {
            setFiltroStatus(e.target.value as ProjectLifecycleStatus | "TODOS");
            setPagina(1);
          }}
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="TODOS">Todos os estados</option>
          <option value="PLANNED">Planeado</option>
          <option value="CONFIRMED">Confirmado</option>
          <option value="IN_PROGRESS">Em execução</option>
          <option value="COMPLETED">Concluído</option>
          <option value="CANCELLED">Cancelado</option>
        </select>

        <select
          value={filtroCategoria}
          onChange={(e) => {
            setFiltroCategoria(e.target.value as ProjectCategory | "TODAS");
            setPagina(1);
          }}
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="TODAS">Todas as categorias</option>
          <option value="EVENTO">Evento</option>
          <option value="BRANDING">Branding</option>
        </select>
      </div>

      {/* Tabela */}
      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                CÓDIGO
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                PROJECTO
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                CATEGORIA
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                ESTADO
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                DATA EVENTO
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                VALOR
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                EQUIPA
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-6 py-16 text-center text-sm text-slate-400"
                >
                  A carregar projectos…
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-6 py-16 text-center text-sm text-red-500"
                >
                  {error}
                </td>
              </tr>
            ) : projects.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-6 py-16 text-center text-sm text-slate-400"
                >
                  Nenhum projecto encontrado.
                </td>
              </tr>
            ) : (
              projects.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => router.push(`/admin/projects/${p.id}`)}
                  className="hover:bg-slate-50/60 transition-colors cursor-pointer"
                >
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {p.code}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-900 leading-snug">
                      {p.name}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {p.client?.name ?? "—"}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                        p.category === "EVENTO"
                          ? "bg-blue-50 text-blue-600"
                          : "bg-purple-50 text-purple-600"
                      }`}
                    >
                      {p.category === "EVENTO" ? "Evento" : "Branding"}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${LIFECYCLE_COLOR[p.lifecycleStatus]}`}
                    >
                      {LIFECYCLE_LABEL[p.lifecycleStatus]}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600 whitespace-nowrap">
                    {p.eventStartDate ? (
                      <span>
                        {fmtDate(p.eventStartDate)}
                        {p.eventEndDate &&
                          p.eventEndDate !== p.eventStartDate && (
                            <span className="text-slate-400">
                              {" "}
                              → {fmtDate(p.eventEndDate)}
                            </span>
                          )}
                      </span>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-sm font-medium text-slate-700">
                    {fmtMzn(p.totalValueMzn)}
                  </td>
                  <td className="px-5 py-4">
                    <span className="flex items-center gap-1.5 text-sm text-slate-500">
                      <Users className="h-3.5 w-3.5" />
                      {p._count.team}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Paginação */}
        {!loading && !error && totalPaginas > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
            <p className="text-xs text-slate-400">
              {(pagina - 1) * POR_PAGINA + 1}–
              {Math.min(pagina * POR_PAGINA, total)} de {total} projectos
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                disabled={pagina === 1}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: totalPaginas }, (_, i) => i + 1).map(
                (p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPagina(p)}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm transition-colors ${
                      p === pagina
                        ? "bg-primary text-white font-medium"
                        : "text-slate-500 hover:bg-slate-100"
                    }`}
                  >
                    {p}
                  </button>
                ),
              )}
              <button
                type="button"
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                disabled={pagina === totalPaginas}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
