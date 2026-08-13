import {
  Briefcase,
  FileText,
  LayoutDashboard,
  PieChart,
  Settings,
  Users,
} from "lucide-react";
import type { NavEntry } from "../Sidebar";

export const adminNav: NavEntry[] = [
  {
    type: "item",
    href: "/admin/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    // sem section → sempre visível
  },
  {
    type: "item",
    href: "/admin/finance",
    label: "Financeiro",
    icon: PieChart,
    section: "FINANCE_DASHBOARD",
  },
  {
    type: "group",
    group: {
      label: "Pipeline",
      icon: FileText,
      children: [
        { href: "/admin/orders", label: "Pedidos", section: "LEADS" },
        { href: "/admin/proposals", label: "Propostas", section: "PROPOSALS" },
        { href: "/admin/projects", label: "Projetos", section: "PROJECTS" },
      ],
    },
  },
  {
    type: "group",
    group: {
      label: "Operação",
      icon: Briefcase,
      children: [
        { href: "/admin/tasks", label: "Tarefas", section: "TASKS" },
        {
          href: "/admin/equipment",
          label: "Equipamentos & Materiais",
          section: "CATALOG",
        },
        {
          href: "/admin/suppliers",
          label: "Fornecedores",
          section: "SUPPLIERS",
        },
        {
          href: "/admin/calendar",
          label: "Calendário de Projectos",
          section: "CALENDAR",
        },
      ],
    },
  },
  {
    type: "group",
    group: {
      label: "Pessoas",
      icon: Users,
      children: [
        { href: "/admin/clients", label: "Clientes (CRM)", section: "CRM" },
        { href: "/admin/staff", label: "Staff", section: "STAFF" },
        { href: "/admin/teams", label: "Equipas", section: "STAFF" },
        {
          href: "/admin/attendance",
          label: "Assiduidade",
          section: "HR_ATTENDANCE",
        },
        {
          href: "/admin/users",
          label: "Utilizadores",
          section: "ACCESS_CONTROL",
        },
      ],
    },
  },
  {
    type: "group",
    group: {
      label: "Configurações",
      icon: Settings,
      children: [
        {
          href: "/admin/access",
          label: "Níveis de Acesso",
          section: "ACCESS_CONTROL",
        },
        {
          href: "/admin/settings",
          label: "Definições da Empresa",
          section: "SETTINGS",
        },
      ],
    },
  },
];
