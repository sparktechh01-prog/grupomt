"use client";

import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type Notification,
  type NotificationType,
} from "@/lib/notifications-api";

// ── Config visual por tipo ──────────────────────────────────────────────────

const TYPE_CONFIG: Record<NotificationType, { label: string; dot: string }> = {
  LEAD_ASSIGNED: { label: "Pedido", dot: "bg-blue-500" },
  PROPOSAL_SENT: { label: "Proposta", dot: "bg-violet-500" },
  PROPOSAL_ACCEPTED: { label: "Proposta", dot: "bg-emerald-500" },
  PROPOSAL_REJECTED: { label: "Proposta", dot: "bg-red-500" },
  TASK_ASSIGNED: { label: "Tarefa", dot: "bg-amber-500" },
  TASK_OVERDUE: { label: "Tarefa", dot: "bg-red-500" },
  EQUIPMENT_CONFLICT: { label: "Equipamento", dot: "bg-orange-500" },
  PROJECT_DATE_OVERLAP: { label: "Projecto", dot: "bg-rose-500" },
  GENERIC: { label: "Geral", dot: "bg-slate-400" },
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days = Math.floor(diff / 86_400_000);
  if (mins < 1) return "agora mesmo";
  if (mins < 60) return `há ${mins} min`;
  if (hours < 24) return `há ${hours}h`;
  if (days < 7) return `há ${days} dia${days !== 1 ? "s" : ""}`;
  return new Date(iso)
    .toLocaleDateString("pt-MZ", { day: "2-digit", month: "short" })
    .replace(".", "");
}

const POR_PAGINA = 30;

// ── Página ─────────────────────────────────────────────────────────────────

export default function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  // Vem directamente de res.meta.hasMore — o servidor já sabe se a página
  // pedida esgotou a colecção, não há razão para o cliente recalcular a
  // partir de items.length/total (ver §3.6 do plano: envelope de paginação).
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  function load(p = 1, f = filter) {
    setLoading(true);
    listNotifications({ unread: f === "unread", page: p, limit: POR_PAGINA })
      .then((res) => {
        setItems(p === 1 ? res.data : (prev) => [...prev, ...res.data]);
        setHasMore(res.meta.hasMore);
        setPage(p);
      })
      .finally(() => setLoading(false));
  }

  // `load` é recriada a cada render; incluí-la nas dependências provocava um
  // ciclo de fetch infinito. O efeito só deve disparar quando o filtro muda.
  // biome-ignore lint/correctness/useExhaustiveDependencies: só reage a `filter`, ver acima
  useEffect(() => {
    load(1, filter);
  }, [filter]);

  async function handleMarkOne(id: string) {
    await markNotificationRead(id);
    setItems((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, readAt: new Date().toISOString() } : n,
      ),
    );
  }

  async function handleMarkAll() {
    setMarking(true);
    try {
      await markAllNotificationsRead();
      setItems((prev) =>
        prev.map((n) => ({
          ...n,
          readAt: n.readAt ?? new Date().toISOString(),
        })),
      );
    } finally {
      setMarking(false);
    }
  }

  const unreadCount = items.filter((n) => !n.readAt).length;

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              Notificações
            </h1>
            {unreadCount > 0 && (
              <p className="text-xs text-slate-500">{unreadCount} por ler</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Filtro */}
          <div className="flex rounded-lg border border-slate-200 bg-white overflow-hidden text-sm">
            {(["all", "unread"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-4 py-2 transition-colors ${
                  filter === f
                    ? "bg-primary text-white font-medium"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {f === "all" ? "Todas" : "Por ler"}
              </button>
            ))}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAll}
              disabled={marking}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-60 transition-colors"
            >
              {marking ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCheck className="h-4 w-4" />
              )}
              Marcar todas como lidas
            </button>
          )}
        </div>
      </div>

      {/* Lista */}
      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
        {loading && items.length === 0 ? (
          <div className="flex items-center justify-center py-24 text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-400">
            <Bell className="h-10 w-10 opacity-30" />
            <p className="text-sm">
              {filter === "unread"
                ? "Não tem notificações por ler."
                : "Não tem notificações."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((n) => {
              const cfg = TYPE_CONFIG[n.type];
              const isUnread = !n.readAt;
              return (
                <li
                  key={n.id}
                  className={`flex items-start gap-4 px-6 py-4 transition-colors ${
                    isUnread ? "bg-primary/[0.03]" : ""
                  } hover:bg-slate-50 cursor-default`}
                >
                  {/* Indicador */}
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 relative">
                    <Bell className="h-4 w-4 text-slate-400" />
                    {isUnread && (
                      <span
                        className={`absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white ${cfg.dot}`}
                      />
                    )}
                  </div>

                  {/* Conteúdo */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 mb-0.5">
                      <span
                        className={`text-sm font-medium ${isUnread ? "text-slate-900" : "text-slate-700"}`}
                      >
                        {n.title}
                      </span>
                      <span className="text-[11px] text-slate-400 whitespace-nowrap">
                        {timeAgo(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 leading-snug">
                      {n.message}
                    </p>
                    <span className="mt-1 inline-block text-[11px] font-medium text-slate-400 uppercase tracking-wide">
                      {cfg.label}
                    </span>
                  </div>

                  {/* Acção marcar lida */}
                  {isUnread && (
                    <button
                      type="button"
                      onClick={() => handleMarkOne(n.id)}
                      title="Marcar como lida"
                      aria-label={`Marcar "${n.title}" como lida`}
                      className="shrink-0 mt-1 flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 hover:text-primary hover:bg-primary/10 transition-colors"
                    >
                      <CheckCheck className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {/* Carregar mais */}
        {hasMore && !loading && (
          <div className="border-t border-slate-100 px-6 py-4 flex justify-center">
            <button
              type="button"
              onClick={() => load(page + 1)}
              className="text-sm text-primary hover:underline"
            >
              Carregar mais
            </button>
          </div>
        )}
        {loading && items.length > 0 && (
          <div className="border-t border-slate-100 px-6 py-4 flex justify-center text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
        )}
      </div>
    </div>
  );
}
