"use client";

import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  File,
  FileImage,
  FileText,
  MapPin,
  Wallet,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  DEFAULT_ERROR_MESSAGE,
  PortalEmpty,
  PortalError,
  PortalLoading,
} from "@/components/portal/PortalStates";
import { Tabs } from "@/components/portal/Tabs";
import { ApiError } from "@/lib/api";
import {
  CATEGORY_LABEL,
  EXTERNAL_STATUS_COLOR,
  EXTERNAL_STATUS_LABEL,
  getMyDocuments,
  getMyPayments,
  getMyProjects,
  type PortalDocument,
  type PortalPayment,
  type PortalProject,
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

function docIcon(mimeType: string | null) {
  if (mimeType?.startsWith("image/")) return FileImage;
  if (mimeType === "application/pdf") return FileText;
  return File;
}

export default function PortalProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<PortalProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMyProjects()
      .then((data) => {
        if (cancelled) return;
        const found = data.find((p) => p.id === params.id) ?? null;
        setProject(found);
        if (!found) setError("Projecto não encontrado.");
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
  }, [params.id]);

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => router.push("/portal/dashboard")}
        className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      {loading ? (
        <PortalLoading />
      ) : error || !project ? (
        <PortalError message={error ?? "Projecto não encontrado."} />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
          <div className="p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                  {project.code}
                </span>
                <h1 className="text-xl font-bold text-slate-900 mt-2">
                  {project.name}
                </h1>
                <p className="text-sm text-slate-400 mt-0.5">
                  {CATEGORY_LABEL[project.category]}
                </p>
              </div>
              <span
                className={`shrink-0 inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${EXTERNAL_STATUS_COLOR[project.lifecycleStatus]}`}
              >
                {EXTERNAL_STATUS_LABEL[project.lifecycleStatus]}
              </span>
            </div>

            <Tabs
              tabs={[
                { id: "overview", label: "Visão Geral" },
                { id: "documents", label: "Documentos" },
                { id: "payments", label: "Pagamentos" },
              ]}
            >
              {(active) => (
                <>
                  {active === "overview" && <OverviewTab project={project} />}
                  {active === "documents" && (
                    <DocumentsTab projectId={project.id} />
                  )}
                  {active === "payments" && (
                    <PaymentsTab projectId={project.id} />
                  )}
                </>
              )}
            </Tabs>
          </div>
        </div>
      )}
    </div>
  );
}

function OverviewTab({ project }: { project: PortalProject }) {
  const progress = Math.max(0, Math.min(100, Number(project.progressPct ?? 0)));
  return (
    <div className="space-y-5">
      {project.description && (
        <p className="text-sm text-slate-600 leading-relaxed">
          {project.description}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {project.location && (
          <div className="flex items-start gap-2 text-sm text-slate-600">
            <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-slate-400" />
            <span>{project.location}</span>
          </div>
        )}
        {project.eventStartDate && (
          <div className="flex items-start gap-2 text-sm text-slate-600">
            <CalendarDays className="h-4 w-4 shrink-0 mt-0.5 text-slate-400" />
            <span>
              {fmtDate(project.eventStartDate)}
              {project.eventEndDate &&
                project.eventEndDate !== project.eventStartDate && (
                  <> → {fmtDate(project.eventEndDate)}</>
                )}
            </span>
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
          <span>Progresso</span>
          <span>{progress}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-100">
          <div
            className="h-2 rounded-full bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function DocumentsTab({ projectId }: { projectId: string }) {
  const [documents, setDocuments] = useState<PortalDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMyDocuments({ projectId })
      .then((data) => {
        if (!cancelled) setDocuments(data);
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
  }, [projectId]);

  if (loading) return <PortalLoading />;
  if (error) return <PortalError message={error} />;
  if (documents.length === 0) {
    return (
      <PortalEmpty
        icon={FileText}
        title="Ainda não existem documentos disponíveis."
        description="Os documentos partilhados neste projecto aparecerão aqui."
      />
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
      {documents.map((doc) => {
        const Icon = docIcon(doc.mimeType);
        return (
          <a
            key={doc.id}
            href={doc.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 px-5 py-4 hover:bg-slate-50/60 transition-colors"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Icon className="h-4.5 w-4.5 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-slate-900 truncate">{doc.name}</p>
              <p className="text-xs text-slate-400 mt-0.5">
                {fmtDate(doc.createdAt)}
              </p>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-slate-300" />
          </a>
        );
      })}
    </div>
  );
}

function PaymentsTab({ projectId }: { projectId: string }) {
  const [payments, setPayments] = useState<PortalPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMyPayments({ projectId })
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
  }, [projectId]);

  if (loading) return <PortalLoading />;
  if (error) return <PortalError message={error} />;
  if (payments.length === 0) {
    return (
      <PortalEmpty
        icon={Wallet}
        title="Ainda não existem pagamentos registados."
        description="Os pagamentos associados a este projecto aparecerão aqui."
      />
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
      {payments.map((p) => (
        <div key={p.id} className="flex items-center gap-3 px-5 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <Wallet className="h-4.5 w-4.5 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium text-slate-900">{fmtMzn(p.amountMzn)}</p>
            <p className="text-xs text-slate-400 mt-0.5">
              {fmtDate(p.paidAt)}
              {p.reference && <span> · Ref. {p.reference}</span>}
            </p>
          </div>
          {p.proofUrl ? (
            <a
              href={p.proofUrl}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 flex items-center gap-1 text-xs text-primary hover:underline"
            >
              Comprovativo
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : (
            <span className="shrink-0 text-xs text-slate-300">
              Sem comprovativo
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
