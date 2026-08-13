"use client";

import { authClient } from "@/lib/auth-client";
import { portalNav } from "../sidebar/nav/portalNav";
import { Sidebar } from "../sidebar/Sidebar";

export function PortalSidebarClient() {
  const { data: session } = authClient.useSession();

  const user = {
    name: session?.user?.name ?? "Cliente",
    role: "Portal do Cliente",
  };

  return (
    <Sidebar
      nav={portalNav}
      homeHref="/portal/dashboard"
      user={user}
      profileHref="/portal/profile"
      notificationsHref={undefined}
      logoutHref="/portal/login"
    />
  );
}
