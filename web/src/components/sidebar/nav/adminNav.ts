import { LayoutDashboard, Users } from "lucide-react";
import type { NavEntry } from "../Sidebar";

/**
 * Navegação do painel M&T.
 *
 * Reduzida às rotas que têm API a suportá-las depois da remoção do domínio
 * Greenbush (ver API-IMPLEMENTATION-PLAN.md §2, tarefa A0-06). Os módulos de
 * construção — projectos/obra, orçamento, autos, BAMs, requisições, stock,
 * pessoal, frota, concursos — entram nas fases A2 a A7.
 *
 * `section` foi retirado de todas as entradas: dependia do sistema de
 * permissões `UserPermission`, removido com o domínio Greenbush. O gating volta
 * na fase A1, sobre `Papel`/`AtribuicaoAcesso` (Mapa Funcional §3.2/§23).
 */
export const adminNav: NavEntry[] = [
  {
    type: "item",
    href: "/admin/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    type: "item",
    href: "/admin/users",
    label: "Utilizadores",
    icon: Users,
  },
];
