"use client";

import { AlertTriangle, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { listProposals } from "@/lib/proposals-api";
import type {
  ProjectCategory,
  ProposalListItem,
  ProposalStatus,
} from "@/lib/types";
import { RowMenu } from "./_components/RowMenu";

const POR_PAGINA = 10;

const statusConfig: Record<ProposalStatus, { label: string; classe: string }> =
  {
    NAO_ENVIADA: {
      label: "Não Enviada",
      classe: "bg-slate-100 text-slate-500",
    },
    EM_PREPARACAO: {
      label: "Em Preparação",
      classe: "bg-amber-50 text-amber-600",
    },
    ENVIADA: { label: "Enviada", classe: "bg-blue-50 text-blue-600" },
    EM_EXECUCAO: {
      label: "Em Execução",
      classe: "bg-indigo-50 text-indigo-600",
    },
    REVERTIDA: { label: "Revertida", classe: "bg-red-50 text-red-600" },
    APROVADA: { label: "Aprovada", classe: "bg-green-50 text-green-700" },
  };

function fmtMzn(val: number) {
  return new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    minimumFractionDigits: 0,
  }).format(val);
}

function fmtDate(iso: string) {
  return new Date(iso)
    .toLocaleDateString("pt-MZ", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(".", "");
}

function diasRestantes(iso: string) {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}

// ── Página ─────────────────────────────────────────────────────────────────

export default function PropostasPage() {
  const router = useRouter();
  const [pesquisa, setPesquisa] = useState("");
  const [pesquisaDebounced, setPesquisaDebounced] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<ProposalStatus | "TODOS">(
    "TODOS",
  );
  const [filtroCategoria, setFiltroCategoria] = useState<
    ProjectCategory | "TODAS"
  >("TODAS");
  const [pagina, setPagina] = useState(1);

  const [proposals, setProposals] = useState<ProposalListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setPesquisaDebounced(pesquisa), 300);
    return () => clearTimeout(t);
  }, [pesquisa]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listProposals({
      status: filtroStatus === "TODOS" ? undefined : filtroStatus,
      category: filtroCategoria === "TODAS" ? undefined : filtroCategoria,
      page: pagina,
      limit: POR_PAGINA,
    })
      .then((res) => {
        if (cancelled) return;
        setProposals(res.data);
        setTotal(res.total);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Erro ao carregar propostas.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filtroStatus, filtroCategoria, pagina, reloadKey]);

  function mudarFiltro(fn: () => void) {
    fn();
    setPagina(1);
  }

  // A API não expõe pesquisa textual em /api/proposals — filtra no cliente
  // sobre a página actual (suficiente para o volume esperado por página).
  const visiveis = proposals.filter((p) => {
    if (!pesquisaDebounced) return true;
    const q = pesquisaDebounced.toLowerCase();
    return (
      p.client.name.toLowerCase().includes(q) ||
      p.title.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q)
    );
  });

  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  return (
    <div className="space-y-5">
      {/* Filtros */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={pesquisa}
            onChange={(e) => setPesquisa(e.target.value)}
            placeholder="Pesquisar por código, cliente ou título…"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
          />
        </div>
        <select
          value={filtroStatus}
          onChange={(e) =>
            mudarFiltro(() =>
              setFiltroStatus(e.target.value as ProposalStatus | "TODOS"),
            )
          }
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        >
          <option value="TODOS">Todos os estados</option>
          <option value="NAO_ENVIADA">Não Enviada</option>
          <option value="EM_PREPARACAO">Em Preparação</option>
          <option value="ENVIADA">Enviada</option>
          <option value="EM_EXECUCAO">Em Execução</option>
          <option value="REVERTIDA">Revertida</option>
          <option value="APROVADA">Aprovada</option>
        </select>
        <select
          value={filtroCategoria}
          onChange={(e) =>
            mudarFiltro(() =>
              setFiltroCategoria(e.target.value as ProjectCategory | "TODAS"),
            )
          }
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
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
                CLIENTE / TÍTULO
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                CATEGORIA
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                VALOR
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                ESTADO
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                VALIDADE
              </th>
              <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                AÇÕES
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
                  A carregar propostas…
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
            ) : visiveis.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-5 py-16 text-center text-sm text-slate-400"
                >
                  Nenhuma proposta encontrada.
                </td>
              </tr>
            ) : (
              visiveis.map((p) => {
                const { label: stLabel, classe: stClasse } =
                  statusConfig[p.status];
                const dias = p.validUntil ? diasRestantes(p.validUntil) : null;
                const expirada =
                  p.status !== "APROVADA" &&
                  p.status !== "REVERTIDA" &&
                  dias !== null &&
                  dias <= 3;
                const totalMzn = p.financial?.totalMzn ?? null;

                return (
                  <tr
                    key={p.id}
                    onClick={() => router.push(`/admin/proposals/${p.id}`)}
                    className="hover:bg-slate-50/60 cursor-pointer transition-colors"
                  >
                    {/* Código + versão */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          {p.code}
                        </span>
                        {p.version > 1 && (
                          <span className="text-xs text-slate-400">
                            v{p.version}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Cliente / Título */}
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-800 leading-tight">
                        {p.client.name}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5 leading-tight">
                        {p.title}
                      </p>
                    </td>

                    {/* Categoria */}
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                          p.category === "EVENTO"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {p.category === "EVENTO" ? "Evento" : "Branding"}
                      </span>
                    </td>

                    {/* Valor */}
                    <td className="px-5 py-4">
                      {totalMzn ? (
                        <span className="font-medium text-slate-800">
                          {fmtMzn(totalMzn)}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>

                    {/* Estado */}
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${stClasse}`}
                      >
                        {stLabel}
                      </span>
                    </td>

                    {/* Validade */}
                    <td className="px-5 py-4">
                      {p.validUntil ? (
                        <div className="flex items-center gap-1.5">
                          <span
                            className={
                              dias !== null && dias < 0
                                ? "text-slate-400 line-through"
                                : "text-slate-700"
                            }
                          >
                            {fmtDate(p.validUntil)}
                          </span>
                          {expirada && (
                            <span
                              title={`${dias} dia${dias !== 1 ? "s" : ""} restante${dias !== 1 ? "s" : ""}`}
                            >
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td
                      className="px-3 py-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <RowMenu
                        proposalId={p.id}
                        status={p.status}
                        onRejected={() => setReloadKey((k) => k + 1)}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Paginação */}
      {!loading && !error && totalPaginas > 1 && (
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
    </div>
  );
}
