"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { roleLabel } from "@/lib/roles";
import { getMyPermissions, type PermissionSection } from "@/lib/users-api";
import { type NavEntry, Sidebar } from "../Sidebar";
import { adminNav } from "./adminNav";

function filterNav(
  nav: NavEntry[],
  allowed: Set<PermissionSection> | null,
): NavEntry[] {
  // null = SUPER_ADMIN ou permissões ainda a carregar → mostra tudo
  if (!allowed) return nav;

  const result: NavEntry[] = [];
  for (const entry of nav) {
    if (entry.type === "item") {
      if (!entry.section || allowed.has(entry.section as PermissionSection))
        result.push(entry);
    } else {
      const children = entry.group.children.filter(
        (c) => !c.section || allowed.has(c.section as PermissionSection),
      );
      if (children.length > 0)
        result.push({ ...entry, group: { ...entry.group, children } });
    }
  }
  return result;
}

export function AdminSidebarClient() {
  const { data: session } = authClient.useSession();
  const userRole = (session?.user as { role?: string } | undefined)?.role;
  const userId = session?.user?.id;

  const [allowed, setAllowed] = useState<Set<PermissionSection> | null>(null);

  useEffect(() => {
    if (!userId) return;
    // SUPER_ADMIN ignora permissões — vê tudo
    if (userRole === "SUPER_ADMIN") {
      setAllowed(null);
      return;
    }
    getMyPermissions()
      .then((perms) =>
        setAllowed(new Set(perms.map((p) => p.section as PermissionSection))),
      )
      .catch(() => setAllowed(new Set())); // em caso de erro, mostra nada por segurança
  }, [userId, userRole]);

  const user = {
    name: session?.user?.name ?? "Utilizador",
    role: roleLabel(userRole),
  };

  const nav = filterNav(adminNav, allowed);

  return <Sidebar nav={nav} homeHref="/admin/dashboard" user={user} />;
}
