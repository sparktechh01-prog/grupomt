"use client";

import { authClient } from "@/lib/auth-client";
import { roleLabel } from "@/lib/roles";
import { Sidebar } from "../Sidebar";
import { adminNav } from "./adminNav";

/**
 * O filtro de navegação por permissões foi removido com o sistema
 * `UserPermission` do domínio Greenbush (API-IMPLEMENTATION-PLAN.md §2.1).
 * Volta na fase A1, quando existir `AtribuicaoAcesso` — nessa altura o filtro
 * passa a considerar também a empresa activa da sessão, não só o utilizador.
 */
export function AdminSidebarClient() {
  const { data: session } = authClient.useSession();
  const userRole = (session?.user as { role?: string } | undefined)?.role;

  const user = {
    name: session?.user?.name ?? "Utilizador",
    role: roleLabel(userRole),
  };

  return <Sidebar nav={adminNav} homeHref="/admin/dashboard" user={user} />;
}
