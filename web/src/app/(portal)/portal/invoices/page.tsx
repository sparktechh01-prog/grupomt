"use client";

import { FileText } from "lucide-react";
import { useEffect, useState } from "react";
import {
  DEFAULT_ERROR_MESSAGE,
  PortalEmpty,
  PortalError,
  PortalLoading,
} from "@/components/portal/PortalStates";
import { ApiError } from "@/lib/api";
import {
  getMyInvoices,
  INVOICE_TYPE_LABEL,
  type PortalInvoice,
} from "@/lib/portal-api";

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso)
    .toLocaleDateString("pt-MZ", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(".", "");
}

function fmtMzn(val: string | number | null | undefined) {
  if (val === null || val === undefined) return "—";
  return new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    minimumFractionDigits: 0,
  }).format(Number(val));
}

export default function PortalInvoicesPage() {
  const [invoices, setInvoices] = useState<PortalInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMyInvoices()
      .then((res) => {
        if (!cancelled) setInvoices(res.data);
      })
      .catch((err) => {
        if (!cancelled)
          setError(
            err instanceof ApiError ? err.message : DEFAULT_ERROR_MESSAGE,
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-5">
      {loading ? (
        <PortalLoading />
      ) : error ? (
        <PortalError message={error} />
      ) : invoices.length === 0 ? (
        <PortalEmpty
          icon={FileText}
          title="Ainda não existem facturas ou recibos disponíveis."
          description="Os documentos financeiros associados aos seus projectos aparecerão aqui."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white divide-y divide-slate-100">
          {invoices.map((inv) => (
            <a
              key={inv.id}
              href={inv.fileUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 px-5 py-4 hover:bg-slate-50/60 transition-colors"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <FileText className="h-4.5 w-4.5 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-slate-900 truncate">
                  {INVOICE_TYPE_LABEL[inv.type]} · {inv.project.name}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {fmtDate(inv.issuedAt ?? inv.createdAt)}
                </p>
              </div>
              <p className="shrink-0 text-sm font-medium text-slate-700">
                {fmtMzn(inv.amountMzn)}
              </p>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
