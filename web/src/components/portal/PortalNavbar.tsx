"use client";

import { usePathname } from "next/navigation";

const pageTitles: Record<string, { title: string; description: string }> = {
  "/portal/dashboard": {
    title: "Dashboard",
    description: "Resumo dos seus projectos e pagamentos",
  },
  "/portal/calendar": {
    title: "Calendário",
    description: "Datas dos eventos dos seus projectos e feriados nacionais",
  },
  "/portal/payments": {
    title: "Pagamentos",
    description: "Histórico de pagamentos associados aos seus projectos",
  },
  "/portal/invoices": {
    title: "Facturas",
    description: "Facturas e recibos dos seus projectos",
  },
  "/portal/profile": {
    title: "O meu perfil",
    description: "Dados de contacto associados à sua conta",
  },
};

export function PortalNavbar() {
  const pathname = usePathname();

  const metaKey = Object.keys(pageTitles).find(
    (k) => pathname === k || pathname.startsWith(`${k}/`),
  );
  const dynamicMeta = pathname.match(/^\/portal\/projects\/[^/]+$/)
    ? {
        title: "Detalhe do Projecto",
        description: "Visão geral, documentos e pagamentos do projecto",
      }
    : undefined;
  const meta = dynamicMeta ??
    (metaKey ? pageTitles[metaKey] : null) ?? {
      title: "Portal do Cliente",
      description: "",
    };

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-slate-200/80 bg-white backdrop-blur-sm py-2">
      <div className="flex items-center justify-between gap-4 px-6 py-1 lg:px-10">
        <div className="min-w-0 pl-12 lg:pl-0">
          <h1 className="text-2xl font-semibold text-slate-900 truncate">
            {meta.title}
          </h1>
          {meta.description && (
            <p className="text-sm text-slate-500">{meta.description}</p>
          )}
        </div>
      </div>
    </header>
  );
}
