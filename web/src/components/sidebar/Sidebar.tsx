"use client";

import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  User,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";

// ── Tipos ──────────────────────────────────────────────────────────────────

export interface NavChild {
  href: string;
  label: string;
  section?: string;
}

export interface NavGroup {
  label: string;
  icon: React.ElementType;
  children: NavChild[];
}

export type NavEntry =
  | {
      type: "item";
      href: string;
      label: string;
      icon: React.ElementType;
      section?: string;
    }
  | { type: "group"; group: NavGroup };

export interface SidebarUser {
  name: string;
  role: string;
}

interface SidebarProps {
  nav: NavEntry[];
  homeHref: string;
  user: SidebarUser;
  /** Destino do link "Perfil" no menu do utilizador. */
  profileHref?: string;
  /** Destino do link "Notificações" no menu do utilizador — omitido se não indicado. */
  notificationsHref?: string;
  /** Destino após terminar sessão. */
  logoutHref?: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function isActive(href: string, pathname: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

// ── Popover (fixo, aparece à direita da sidebar colapsada) ─────────────────

interface PopoverState {
  label: string;
  children: NavChild[];
  top: number;
}

// ── Componente ─────────────────────────────────────────────────────────────

export function Sidebar({
  nav,
  homeHref,
  user,
  profileHref = "/admin/profile",
  notificationsHref = "/admin/notifications",
  logoutHref = "/login",
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [popover, setPopover] = useState<PopoverState | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const userMenuRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Inicializa grupos abertos com base na rota activa. Incluir `nav`/`pathname`
  // nas dependências faria o efeito re-correr em cada navegação e repor
  // `openGroups`, descartando os grupos que o utilizador abriu ou fechou — o
  // estado inicial deriva da rota de entrada, não de cada rota.
  // biome-ignore lint/correctness/useExhaustiveDependencies: só na montagem, ver acima
  useEffect(() => {
    const initial: Record<string, boolean> = {};
    for (const entry of nav) {
      if (entry.type === "group") {
        initial[entry.group.label] = entry.group.children.some((c) =>
          isActive(c.href, pathname),
        );
      }
    }
    setOpenGroups(initial);
  }, []);

  // Lê estado colapsado do localStorage (evita mismatch SSR)
  useEffect(() => {
    if (localStorage.getItem("sidebar-collapsed") === "true")
      setCollapsed(true);
  }, []);

  // Persiste estado colapsado
  useEffect(() => {
    localStorage.setItem("sidebar-collapsed", String(collapsed));
  }, [collapsed]);

  // Fecha popover ao mudar de rota. `pathname` não é lido no corpo do efeito —
  // está na lista como gatilho, que é exactamente o propósito. Removê-lo (a
  // "correcção" sugerida) faria o efeito correr só na montagem e o popover
  // deixaria de fechar ao navegar.
  // biome-ignore lint/correctness/useExhaustiveDependencies: dependência-gatilho, ver acima
  useEffect(() => {
    setPopover(null);
  }, [pathname]);

  // Fecha menus ao clicar fora
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setPopover(null);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function toggleGroup(label: string) {
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  }

  function handleGroupCollapsed(
    e: React.MouseEvent<HTMLButtonElement>,
    group: NavGroup,
  ) {
    const rect = e.currentTarget.getBoundingClientRect();
    setPopover((prev) =>
      prev?.label === group.label
        ? null
        : { label: group.label, children: group.children, top: rect.top },
    );
  }

  function toggleCollapsed() {
    setCollapsed((v) => !v);
    setPopover(null);
  }

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <>
      {/* ── Botão abrir mobile ── */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="fixed top-4 left-4 z-50 flex h-11 w-11 items-center justify-center rounded-xl bg-white border border-slate-200 shadow-lg lg:hidden"
        aria-label="Abrir menu"
      >
        <Menu className="h-5 w-5 text-slate-700" />
      </button>

      {/* ── Overlay mobile ── */}
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden border-0 cursor-default"
          onClick={() => setMobileOpen(false)}
          aria-label="Fechar menu"
        />
      )}

      {/* ── Sidebar ── */}
      <aside
        className={[
          "fixed inset-y-0 left-0 z-50 flex flex-col bg-white shadow-2xl",
          "transition-all duration-300 ease-in-out",
          "lg:static lg:z-auto lg:h-screen lg:shadow-none lg:border-r lg:border-slate-200/80",
          // Mobile: slide-in quando aberto, sempre 256 px de largura
          mobileOpen
            ? "translate-x-0 w-64"
            : "-translate-x-full lg:translate-x-0",
          // Desktop: colapsa para 64 px
          collapsed ? "lg:w-16" : "lg:w-64 xl:w-70",
        ].join(" ")}
      >
        {/* ── Logo + botão toggle ── */}
        <div className="flex items-center justify-between px-3 py-4 border-b border-slate-100 min-h-16">
          {/* Logo completo: visível no mobile e no desktop expandido */}
          <Link
            href={homeHref}
            className={`flex-1 min-w-0 ${collapsed ? "lg:hidden" : ""}`}
          >
            <Image
              src="/greenbush.png"
              alt="Greenbush"
              width={140}
              height={36}
              style={{ height: "auto" }}
              className="shrink-0"
              priority
            />
          </Link>

          {/* Logo ícone: apenas no desktop colapsado */}

          {/* Toggle desktop */}
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? "Expandir menu" : "Recolher menu"}
            className="hidden lg:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>

          {/* Fechar mobile */}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 lg:hidden"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* ── Navegação ── */}
        <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {nav.map((entry) => {
            if (entry.type === "item") {
              const Icon = entry.icon;
              const active = isActive(entry.href, pathname);
              return (
                <Link
                  key={entry.href}
                  href={entry.href}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? entry.label : undefined}
                  className={[
                    "flex items-center gap-3 rounded-lg p-3 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-white shadow-sm shadow-primary/20"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                    collapsed ? "lg:justify-center lg:px-0" : "",
                  ].join(" ")}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className={`truncate ${collapsed ? "lg:hidden" : ""}`}>
                    {entry.label}
                  </span>
                </Link>
              );
            }

            // ── Grupo ──────────────────────────────────────────────────────
            const { group } = entry;
            const Icon = group.icon;
            const isOpen = openGroups[group.label] ?? false;
            const groupActive = group.children.some((c) =>
              isActive(c.href, pathname),
            );
            const popoverOpen = popover?.label === group.label;

            return (
              <div key={group.label}>
                {/* Botão colapsado — ícone apenas, só no desktop quando collapsed */}
                <button
                  type="button"
                  onClick={(e) => handleGroupCollapsed(e, group)}
                  title={group.label}
                  className={[
                    "hidden w-full items-center justify-center rounded-lg p-3 transition-colors",
                    collapsed ? "lg:flex" : "",
                    groupActive || popoverOpen
                      ? "bg-primary/10 text-primary"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                  ].join(" ")}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                </button>

                {/* Accordeão expandido — mobile sempre, desktop apenas quando expandido */}
                <div className={collapsed ? "lg:hidden" : ""}>
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.label)}
                    className={[
                      "flex w-full items-center gap-3 rounded-lg p-3 text-sm font-medium transition-colors text-left",
                      groupActive && !isOpen
                        ? "text-primary"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                    ].join(" ")}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="flex-1 truncate">{group.label}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="ml-4 mt-0.5 border-l border-slate-200 pl-3 space-y-0.5">
                      {group.children.map((child) => {
                        const childActive = isActive(child.href, pathname);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setMobileOpen(false)}
                            className={[
                              "flex items-center rounded-lg px-3 py-2.5 text-sm transition-colors",
                              childActive
                                ? "bg-primary text-white font-medium shadow-sm shadow-primary/20"
                                : "text-slate-500 hover:bg-slate-100 hover:text-slate-900",
                            ].join(" ")}
                          >
                            <span className="truncate">{child.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </nav>

        {/* ── Utilizador ── */}
        <div
          ref={userMenuRef}
          className="relative border-t border-slate-200/80 p-2"
        >
          <button
            type="button"
            onClick={() => setUserMenuOpen((v) => !v)}
            title={collapsed ? `${user.name} · ${user.role}` : undefined}
            className={`flex w-full items-center gap-3 rounded-lg p-2 transition-colors hover:bg-slate-100 ${
              collapsed ? "lg:justify-center" : ""
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
              {initials}
            </div>
            <div
              className={`min-w-0 flex-1 text-left ${collapsed ? "lg:hidden" : ""}`}
            >
              <p className="truncate text-sm font-medium text-slate-900">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-slate-500">{user.role}</p>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                userMenuOpen ? "rotate-180" : ""
              } ${collapsed ? "lg:hidden" : ""}`}
            />
          </button>

          {userMenuOpen && (
            <div
              className={[
                "absolute z-50 min-w-44 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg",
                // Expandido: sobe acima do botão
                // Colapsado desktop: aparece à direita
                collapsed
                  ? "bottom-0 left-full ml-2"
                  : "bottom-full left-2 right-2 mb-2",
              ].join(" ")}
            >
              <Link
                href={profileHref}
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 rounded-t-lg"
                onClick={() => setUserMenuOpen(false)}
              >
                <User className="h-4 w-4 shrink-0" /> Perfil
              </Link>
              {notificationsHref && (
                <Link
                  href={notificationsHref}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <Bell className="h-4 w-4 shrink-0" /> Notificações
                </Link>
              )}
              <div className="my-1 h-px bg-slate-100" />
              <button
                type="button"
                onClick={async () => {
                  await authClient.signOut();
                  router.push(logoutHref);
                  router.refresh();
                }}
                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-b-lg"
              >
                <LogOut className="h-4 w-4 shrink-0" /> Terminar sessão
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ── Popover de grupo (colapsado, fixo) ── */}
      {popover && (
        <div
          ref={popoverRef}
          style={{ top: popover.top, left: 64 }}
          className="fixed z-200 min-w-48 rounded-xl border border-slate-200 bg-white py-2 shadow-xl"
        >
          <p className="px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {popover.label}
          </p>
          {popover.children.map((child) => {
            const active = isActive(child.href, pathname);
            return (
              <Link
                key={child.href}
                href={child.href}
                onClick={() => setPopover(null)}
                className={[
                  "flex items-center px-4 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                ].join(" ")}
              >
                {child.label}
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
