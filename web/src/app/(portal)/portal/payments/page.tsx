"use client";

import { ExternalLink, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import {
  DEFAULT_ERROR_MESSAGE,
  PortalEmpty,
  PortalError,
  PortalLoading,
} from "@/components/portal/PortalStates";
import { ApiError } from "@/lib/api";
import { getMyPayments, type PortalPayment } from "@/lib/portal-api";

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

export default function PortalPaymentsPage() {
  const [payments, setPayments] = useState<PortalPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMyPayments()
      .then((data) => {
        if (!cancelled) setPayments(data);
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
      ) : payments.length === 0 ? (
        <PortalEmpty
          icon={Wallet}
          title="Ainda não existem pagamentos registados."
          description="Os pagamentos associados aos seus projectos aparecerão aqui."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white divide-y divide-slate-100">
          {payments.map((p) => (
            <div key={p.id} className="flex items-center gap-3 px-5 py-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Wallet className="h-4.5 w-4.5 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-slate-900 truncate">
                  {p.project.code} · {p.project.name}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {fmtDate(p.paidAt)}
                  {p.reference && <span> · Ref. {p.reference}</span>}
                </p>
              </div>
              <div className="shrink-0 flex flex-col items-end gap-1">
                <p className="text-sm font-medium text-slate-700">
                  {fmtMzn(p.amountMzn)}
                </p>
                {p.proofUrl ? (
                  <a
                    href={p.proofUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    Comprovativo
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="text-xs text-slate-300">
                    Sem comprovativo
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
