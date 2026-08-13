"use client";

import { ChevronLeft, ChevronRight, Clock, Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { listLeads } from "@/lib/leads-api";
import { listSettingItems, type SettingListItem } from "@/lib/settings-api";
import type {
  LeadListItem,
  LeadStatus,
  Priority,
  ProjectCategory,
} from "@/lib/types";
import { RowMenu } from "./_components/RowMenu";

const POR_PAGINA = 10;

const statusConfig: Record<LeadStatus, { label: string; classe: string }> = {
  NEW: { label: "Novo", classe: "bg-slate-100 text-slate-600" },
  QUALIFYING: { label: "Em análise", classe: "bg-blue-50 text-blue-600" },
  NEGOTIATION: { label: "Em negociação", classe: "bg-amber-50 text-amber-600" },
  CONVERTED: { label: "Convertido", classe: "bg-green-50 text-green-700" },
  LOST: { label: "Perdido", classe: "bg-red-50 text-red-600" },
  CANCELLED: { label: "Cancelado", classe: "bg-slate-100 text-slate-400" },
};

const priorityConfig: Record<Priority, { label: string; classe: string }> = {
  URGENT: { label: "Urgente", classe: "text-red-600 font-semibold" },
  HIGH: { label: "Alta", classe: "text-orange-500 font-medium" },
  MEDIUM: { label: "Média", classe: "text-amber-500" },
  LOW: { label: "Baixa", classe: "text-slate-400" },
};

function formatDate(iso: string) {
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

export default function PedidosPage() {
  const router = useRouter();
  const [pesquisa, setPesquisa] = useState("");
  const [pesquisaDebounced, setPesquisaDebounced] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<LeadStatus | "TODOS">(
    "TODOS",
  );
  const [filtroCategoria, setFiltroCategoria] = useState<
    ProjectCategory | "TODAS"
  >("TODAS");
  const [pagina, setPagina] = useState(1);

  const [leads, setLeads] = useState<LeadListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [categories, setCategories] = useState<SettingListItem[]>([]);

  useEffect(() => {
    listSettingItems("ORDER_CATEGORY")
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setPesquisaDebounced(pesquisa), 300);
    return () => clearTimeout(t);
  }, [pesquisa]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listLeads({
      status: filtroStatus === "TODOS" ? undefined : filtroStatus,
      category: filtroCategoria === "TODAS" ? undefined : filtroCategoria,
      search: pesquisaDebounced || undefined,
      page: pagina,
      limit: POR_PAGINA,
    })
      .then((res) => {
        if (cancelled) return;
        setLeads(res.data);
        setTotal(res.total);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Erro ao carregar pedidos.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filtroStatus, filtroCategoria, pesquisaDebounced, pagina, reloadKey]);

  function mudarFiltro(fn: () => void) {
    fn();
    setPagina(1);
  }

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
            placeholder="Pesquisar código, cliente ou evento…"
            className="h-10 w-full pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
          />
        </div>

        <select
          value={filtroStatus}
          onChange={(e) =>
            mudarFiltro(() =>
              setFiltroStatus(e.target.value as LeadStatus | "TODOS"),
            )
          }
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="TODOS">Todos os estados</option>
          <option value="NEW">Novo</option>
          <option value="QUALIFYING">Em análise</option>
          <option value="NEGOTIATION">Em negociação</option>
          <option value="CONVERTED">Convertido</option>
          <option value="LOST">Perdido</option>
          <option value="CANCELLED">Cancelado</option>
        </select>

        <select
          value={filtroCategoria}
          onChange={(e) =>
            mudarFiltro(() =>
              setFiltroCategoria(e.target.value as ProjectCategory | "TODAS"),
            )
          }
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="TODAS">Todas as categorias</option>
          {categories.map((c) => (
            <option key={c.id} value={c.label}>
              {c.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => router.push("/admin/orders/new")}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 h-10 text-sm font-medium text-white hover:bg-primary/90 transition-colors shrink-0"
        >
          <Plus className="h-4 w-4" />
          Novo pedido
        </button>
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
                CLIENTE / EVENTO
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                CATEGORIA
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                ESTADO
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                PRIORIDADE
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                PRAZO PROPOSTA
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
                  className="px-6 py-16 text-center text-sm text-slate-400"
                >
                  A carregar pedidos…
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
            ) : leads.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-6 py-16 text-center text-sm text-slate-400"
                >
                  {leads.length === 0
                    ? "Nenhum pedido encontrado."
                    : 'Todos os pedidos desta página já foram convertidos em proposta — active "Mostrar já convertidos" para os ver.'}
                </td>
              </tr>
            ) : (
              leads.map((lead) => {
                const dias = lead.companyPlannedDate
                  ? diasRestantes(lead.companyPlannedDate)
                  : null;
                const prazoUrgente = dias !== null && dias >= 0 && dias <= 2;
                const prazoProximo = dias !== null && dias >= 0 && dias <= 7;
                const { label: statusLabel, classe: statusClasse } =
                  statusConfig[lead.status];
                const { label: prioLabel, classe: prioClasse } =
                  priorityConfig[lead.priority];

                return (
                  <tr
                    key={lead.id}
                    onClick={() => router.push(`/admin/orders/${lead.id}`)}
                    className="hover:bg-slate-50/60 transition-colors cursor-pointer"
                  >
                    {/* Código */}
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        {lead.code}
                      </span>
                    </td>

                    {/* Cliente + Evento */}
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900 leading-snug">
                        {lead.client.name}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                        {lead.eventName}
                      </p>
                    </td>

                    {/* Categoria */}
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium bg-blue-50 text-blue-600">
                        {lead.category}
                      </span>
                    </td>

                    {/* Estado */}
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${statusClasse}`}
                      >
                        {statusLabel}
                      </span>
                    </td>

                    {/* Prioridade */}
                    <td className={`px-5 py-4 text-sm ${prioClasse}`}>
                      {prioLabel}
                    </td>

                    {/* Prazo proposta */}
                    <td className="px-5 py-4">
                      {lead.companyPlannedDate ? (
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-sm font-medium ${prazoUrgente ? "text-red-500" : prazoProximo ? "text-amber-500" : "text-slate-700"}`}
                          >
                            {formatDate(lead.companyPlannedDate)}
                          </span>
                          {prazoUrgente && dias !== null && (
                            <span
                              title={`${dias} dia${dias !== 1 ? "s" : ""} restante${dias !== 1 ? "s" : ""}`}
                              className="cursor-default shrink-0"
                            >
                              <Clock className="h-3.5 w-3.5 text-red-500" />
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>

                    {/* Acções */}
                    <td
                      className="px-4 py-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <RowMenu
                        leadId={lead.id}
                        eventName={lead.eventName}
                        canEdit={lead.status !== "CONVERTED"}
                        canConvert={
                          lead.status !== "CONVERTED" &&
                          lead.status !== "LOST" &&
                          lead.status !== "CANCELLED"
                        }
                        canCancel={
                          lead.status !== "CONVERTED" &&
                          lead.status !== "LOST" &&
                          lead.status !== "CANCELLED"
                        }
                        onCancelled={() => setReloadKey((k) => k + 1)}
                        onConverted={() => setReloadKey((k) => k + 1)}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* Paginação */}
        {!loading && !error && totalPaginas > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
            <p className="text-xs text-slate-400">
              {(pagina - 1) * POR_PAGINA + 1}–
              {Math.min(pagina * POR_PAGINA, total)} de {total} pedidos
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
