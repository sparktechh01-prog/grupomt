import { CalendarDays, LayoutDashboard, User, Wallet } from "lucide-react";
import type { NavEntry } from "../Sidebar";

export const portalNav: NavEntry[] = [
  {
    type: "item",
    href: "/portal/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    type: "item",
    href: "/portal/calendar",
    label: "Calendário",
    icon: CalendarDays,
  },
  { type: "item", href: "/portal/payments", label: "Pagamentos", icon: Wallet },
  { type: "item", href: "/portal/profile", label: "Perfil", icon: User },
];
