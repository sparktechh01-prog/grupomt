"use client";

import { usePathname } from "next/navigation";
import { PortalNavbar } from "./PortalNavbar";
import { PortalSidebarClient } from "./PortalSidebarClient";

export function PortalChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/portal/login" || pathname === "/portal/change-password") {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <PortalSidebarClient />
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <PortalNavbar />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-white">
          {children}
        </main>
      </div>
    </div>
  );
}
