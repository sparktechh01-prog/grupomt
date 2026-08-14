"use client";

import { Bell, Check, HelpCircle, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type Notification,
} from "@/lib/notifications-api";

// ── Títulos de página ──────────────────────────────────────────────────────

const pageTitles: Record<string, { title: string; description: string }> = {
  "/admin/dashboard": {
    title: "Dashboard",
    description: "Visão geral do desempenho e actividade recente",
  },
  "/admin/finance": {
    title: "Financeiro",
    description: "Receitas, pagamentos e situação financeira dos projectos",
  },
  // Pipeline
  "/admin/orders": {
    title: "Pedidos",
    description: "Gestão de leads e pedidos de clientes",
  },
  "/admin/proposals": {
    title: "Propostas",
    description: "Orçamentos e propostas comerciais",
  },
  "/admin/projects": {
    title: "Projetos",
    description: "Acompanhamento de projetos em execução",
  },
  // Operação
  "/admin/tasks": {
    title: "Tarefas",
    description: "Tarefas operacionais atribuídas à equipa",
  },
  "/admin/equipment": {
    title: "Equipamentos & Materiais",
    description: "Catálogo de equipamentos próprios e externos",
  },
  "/admin/suppliers": {
    title: "Fornecedores",
    description: "Gestão de fornecedores e parceiros",
  },
  "/admin/calendar": {
    title: "Calendário de Projectos",
    description: "Vista de agenda e calendário de projectos",
  },
  // Pessoas
  "/admin/clients": {
    title: "Clientes (CRM)",
    description: "Base de dados de clientes e contactos",
  },
  "/admin/staff": {
    title: "Staff",
    description: "Colaboradores e dados de recursos humanos",
  },
  "/admin/teams": {
    title: "Equipas",
    description: "Equipas e grupos de trabalho",
  },
  "/admin/attendance": {
    title: "Assiduidade",
    description: "Registo de presenças e ausências do staff",
  },
  "/admin/users": {
    title: "Utilizadores",
    description: "Contas de acesso à plataforma",
  },
  // Sistema
  "/admin/access": {
    title: "Níveis de Acesso",
    description: "Permissões de acesso por utilizador e secção",
  },
  "/admin/settings": {
    title: "Definições da Empresa",
    description: "Configurações gerais da organização",
  },
  // Conta
  "/admin/profile": {
    title: "O meu perfil",
    description: "Editar dados pessoais e alterar palavra-passe",
  },
  "/admin/notifications": {
    title: "Notificações",
    description: "Histórico de notificações recebidas na plataforma",
  },
  "/admin/help": {
    title: "Central de ajuda",
    description: "Documentação e perguntas frequentes sobre a plataforma",
  },
};

// ── Tempo relativo ─────────────────────────────────────────────────────────

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "agora";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

// ── Componente ─────────────────────────────────────────────────────────────

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  // Título da página actual
  const metaKey = Object.keys(pageTitles).find(
    (k) => pathname === k || pathname.startsWith(`${k}/`),
  );
  const dynamicMeta = pathname.match(/^\/admin\/projects\/[^/]+$/)
    ? {
        title: "Detalhe do Projecto",
        description: "Visão geral, equipa, tarefas e documentos do projecto",
      }
    : pathname.match(/^\/admin\/proposals\/[^/]+$/)
      ? {
          title: "Detalhe da Proposta",
          description: "Secções técnica, financeira e documentos da proposta",
        }
      : pathname.match(/^\/admin\/orders\/[^/]+$/)
        ? {
            title: "Detalhe do Pedido",
            description: "Informação e histórico do pedido",
          }
        : pathname.match(/^\/admin\/suppliers\/[^/]+$/)
          ? {
              title: "Detalhe do Fornecedor",
              description: "Informação, catálogo e pagamentos do fornecedor",
            }
          : undefined;
  const meta = dynamicMeta ??
    (metaKey ? pageTitles[metaKey] : null) ?? {
      title: "Página",
      description: "",
    };

  const unreadCount = notifs.filter((n) => !n.readAt).length;

  // Carrega as últimas 8 notificações ao montar
  useEffect(() => {
    listNotifications({ limit: 8, page: 1 })
      .then((res) => setNotifs(res.data))
      .catch(() => {});
  }, []);

  // Fecha o dropdown ao clicar fora
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  async function handleMarkOne(id: string) {
    await markNotificationRead(id).catch(() => {});
    setNotifs((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, readAt: new Date().toISOString() } : n,
      ),
    );
  }

  async function handleMarkAll() {
    await markAllNotificationsRead().catch(() => {});
    setNotifs((prev) =>
      prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })),
    );
  }

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-slate-200/80 bg-white backdrop-blur-sm py-2">
      <div className="flex items-center justify-between gap-4 px-6 py-1 lg:px-10">
        {/* Título + descrição */}
        <div className="min-w-0 pl-12 lg:pl-0">
          <h1 className="text-2xl font-semibold text-slate-900 truncate">
            {meta.title}
          </h1>
          {meta.description && (
            <p className="text-sm text-slate-500">{meta.description}</p>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Pesquisa */}
          <div className="relative hidden md:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pesquisar..."
              className="h-9 w-44 lg:w-64 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          {/* Ajuda */}
          <button
            type="button"
            onClick={() => router.push("/admin/help")}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label="Ajuda"
          >
            <HelpCircle className="h-5 w-5" />
          </button>

          {/* Notificações */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              aria-label="Notificações"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 z-50 w-80 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                {/* Cabeçalho do dropdown */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Notificações
                    {unreadCount > 0 && (
                      <span className="ml-2 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                        {unreadCount}
                      </span>
                    )}
                  </h3>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAll}
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      <Check className="h-3 w-3" /> Marcar todas
                    </button>
                  )}
                </div>

                {/* Lista */}
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-50">
                  {notifs.length === 0 ? (
                    <div className="py-10 text-center text-sm text-slate-400">
                      Sem notificações
                    </div>
                  ) : (
                    notifs.map((n) => {
                      const isUnread = !n.readAt;
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => isUnread && handleMarkOne(n.id)}
                          className={`w-full text-left px-4 py-3 transition-colors hover:bg-slate-50 ${
                            isUnread ? "bg-primary/[0.03]" : ""
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            {isUnread ? (
                              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                            ) : (
                              <span className="mt-1.5 h-2 w-2 shrink-0" />
                            )}
                            <div className="flex-1 min-w-0">
                              <p
                                className={`text-sm truncate ${isUnread ? "font-semibold text-slate-900" : "font-medium text-slate-700"}`}
                              >
                                {n.title}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                                {n.message}
                              </p>
                            </div>
                            <span className="text-[10px] text-slate-400 shrink-0 mt-0.5">
                              {timeAgo(n.createdAt)}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Rodapé — Ver todas */}
                <div className="border-t border-slate-100 px-4 py-2.5">
                  <Link
                    href="/admin/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="flex items-center justify-center text-xs font-medium text-primary hover:underline"
                  >
                    Ver todas as notificações →
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
