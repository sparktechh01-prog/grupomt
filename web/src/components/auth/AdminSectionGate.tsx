"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { adminNav } from "@/components/sidebar/nav/adminNav";
import type { NavEntry } from "@/components/sidebar/Sidebar";
import { authClient } from "@/lib/auth-client";
import { getMyPermissions, type PermissionSection } from "@/lib/users-api";

interface RouteSection {
  href: string;
  section: PermissionSection;
}

function flattenSections(nav: NavEntry[]): RouteSection[] {
  const result: RouteSection[] = [];
  for (const entry of nav) {
    if (entry.type === "item") {
      if (entry.section)
        result.push({
          href: entry.href,
          section: entry.section as PermissionSection,
        });
    } else {
      for (const child of entry.group.children) {
        if (child.section)
          result.push({
            href: child.href,
            section: child.section as PermissionSection,
          });
      }
    }
  }
  // Prefixos mais longos primeiro, para /admin/staff não capturar /admin/staff/teams por engano.
  return result.sort((a, b) => b.href.length - a.href.length);
}

const ROUTE_SECTIONS = flattenSections(adminNav);

function sectionForPath(pathname: string): PermissionSection | null {
  const match = ROUTE_SECTIONS.find(
    (r) => pathname === r.href || pathname.startsWith(r.href + "/"),
  );
  return match ? match.section : null;
}

/**
 * Rede de segurança client-side equivalente ao filtro já aplicado na sidebar:
 * a sidebar só esconde o link, mas navegar directamente para o URL de um
 * módulo sem permissão continuava a renderizar a página. Este gate bloqueia
 * esse caso, redireccionando para o dashboard.
 */
export function AdminSectionGate() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = authClient.useSession();
  const userRole = (session?.user as { role?: string } | undefined)?.role;
  const userId = session?.user?.id;

  useEffect(() => {
    if (isPending || !userId) return;
    if (userRole === "SUPER_ADMIN" || userRole === "DIRECTOR") return;

    const section = sectionForPath(pathname);
    if (!section) return; // rota sem secção associada (ex: dashboard) → sempre acessível

    let cancelled = false;
    getMyPermissions()
      .then((perms) => {
        if (cancelled) return;
        const allowed = perms.some((p) => p.section === section);
        if (!allowed) router.replace("/admin/dashboard");
      })
      .catch(() => {
        if (!cancelled) router.replace("/admin/dashboard");
      });
    return () => {
      cancelled = true;
    };
  }, [pathname, userId, userRole, isPending, router]);

  return null;
}
