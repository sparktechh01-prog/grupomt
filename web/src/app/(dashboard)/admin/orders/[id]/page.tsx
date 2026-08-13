"use client";

import {
  AlertTriangle,
  ArrowRightLeft,
  Calendar,
  ChevronLeft,
  MapPin,
  Users,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { getLead } from "@/lib/leads-api";
import { createProposalFromLead } from "@/lib/proposals-api";
import type { LeadDetail, LeadSource, LeadStatus, Priority } from "@/lib/types";

// ── Config ─────────────────────────────────────────────────────────────────

const statusConfig: Record<LeadStatus, { label: string; classe: string }> = {
  NEW: { label: "Novo", classe: "bg-slate-100 text-slate-600" },
  QUALIFYING: { label: "Em análise", classe: "bg-blue-50 text-blue-600" },
  NEGOTIATION: { label: "Em negociação", classe: "bg-amber-50 text-amber-600" },
  CONVERTED: { label: "Convertido", classe: "bg-green-50 text-green-700" },
  LOST: { label: "Perdido", classe: "bg-red-50 text-red-600" },
  CANCELLED: { label: "Cancelado", classe: "bg-slate-100 text-slate-400" },
};

const priorityConfig: Record<Priority, { label: string; classe: string }> = {
  URGENT: { label: "Urgente", classe: "text-red-600 font-semibold" },
  HIGH: { label: "Alta", classe: "text-orange-500 font-medium" },
  MEDIUM: { label: "Média", classe: "text-amber-500" },
  LOW: { label: "Baixa", classe: "text-slate-400" },
};

const sourceLabels: Record<LeadSource, string> = {
  PHONE: "Telefone",
  EMAIL: "Email",
  REFERRAL: "Referência",
  SOCIAL: "Redes sociais",
  WEBSITE: "Website",
  EVENTO: "Evento",
  OUTRO: "Outro",
};

function fmt(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso)
    .toLocaleDateString("pt-MZ", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(".", "");
}

function fmtMzn(val?: number | null) {
  if (!val) return "—";
  return new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    minimumFractionDigits: 0,
  }).format(val);
}

function Meta({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-slate-100 last:border-0">
      <span className="text-xs text-slate-500 font-medium shrink-0 mt-0.5">
        {label}
      </span>
      <span className="text-sm text-slate-800 text-right">{children}</span>
    </div>
  );
}

// ── Página ─────────────────────────────────────────────────────────────────

export default function PedidoDetalhe() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [lead, setLead] = useState<LeadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getLead(id)
      .then((data) => {
        if (!cancelled) setLead(data);
      })
      .catch((err) => {
        if (!cancelled)
          setError(
            err instanceof Error ? err.message : "Erro ao carregar pedido.",
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function converterEmProposta() {
    if (!lead) return;
    setConverting(true);
    try {
      const proposal = await createProposalFromLead(lead.id, {
        title: lead.eventName,
      });
      router.push(`/admin/proposals/${proposal.id}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao converter pedido em proposta.",
      );
      setConverting(false);
      setShowConvertModal(false);
    }
  }

  if (loading) {
    return (
      <div className="py-32 text-center text-sm text-slate-400">
        A carregar pedido…
      </div>
    );
  }

  if (error && !lead) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-slate-400">
        <p className="text-sm text-red-500">{error}</p>
        <button
          type="button"
          onClick={() => router.push("/admin/orders")}
          className="mt-4 text-sm text-primary hover:underline"
        >
          Voltar à lista
        </button>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-slate-400">
        <p className="text-sm">Pedido não encontrado.</p>
        <button
          type="button"
          onClick={() => router.push("/admin/orders")}
          className="mt-4 text-sm text-primary hover:underline"
        >
          Voltar à lista
        </button>
      </div>
    );
  }

  const { label: statusLabel, classe: statusClasse } =
    statusConfig[lead.status];
  const { label: prioLabel, classe: prioClasse } =
    priorityConfig[lead.priority];
  const hasConditions = lead.conditions.length > 0;
  const podeConverter =
    lead.status !== "CONVERTED" &&
    lead.status !== "LOST" &&
    lead.status !== "CANCELLED";

  return (
    <div className="space-y-6">
      {/* Topo */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.push("/admin/orders")}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          Voltar a lista de pedidos
        </button>
        <div className="flex items-center gap-2">
          {podeConverter && (
            <button
              type="button"
              onClick={() => setShowConvertModal(true)}
              disabled={converting}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              {converting ? "A converter…" : "Converter em proposta"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
            {lead.code}
          </span>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${statusClasse}`}
          >
            {statusLabel}
          </span>
          <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium bg-blue-50 text-blue-600">
            {lead.category}
          </span>
          {hasConditions && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-600">
              <AlertTriangle className="h-3 w-3" /> Tem condicionantes
            </span>
          )}
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 leading-tight">
            {lead.eventName}
          </h1>
          <p className="text-base text-slate-500 mt-1">
            {lead.client.clientType === "EMPRESA"
              ? lead.client.company || lead.client.name
              : lead.client.name}
          </p>
        </div>
      </div>

      {/* Conteúdo */}
      <div className="grid grid-cols-3 gap-5 items-start">
        {/* ── Card principal ── */}
        <div className="col-span-2 rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
          {/* Briefing */}
          <div className="p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 mb-3">
              Briefing
            </p>
            <p className="text-sm text-slate-700 leading-relaxed">
              {lead.briefing}
            </p>
          </div>

          {/* Requisitos */}
          {(lead.requirementItems.length > 0 || lead.requirements) && (
            <div className="px-6 pb-6 pt-0">
              <div className="border-t border-slate-100 pt-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 mb-3">
                  Requisitos específicos
                </p>
                {lead.requirementItems.length > 0 && (
                  <ul className="mb-2 flex flex-wrap gap-2">
                    {lead.requirementItems.map((ri) => (
                      <li
                        key={ri.id}
                        className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600"
                      >
                        {ri.item?.label ?? ri.itemId}
                      </li>
                    ))}
                  </ul>
                )}
                {lead.requirements && (
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {lead.requirements}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Anexos */}
          {lead.attachments.length > 0 && (
            <div className="px-6 pb-6 pt-0">
              <div className="border-t border-slate-100 pt-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 mb-3">
                  Anexos
                </p>
                <ul className="space-y-2">
                  {lead.attachments.map((a) => (
                    <li key={a.id}>
                      <a
                        href={a.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 text-sm text-primary hover:underline"
                      >
                        {a.mimeType?.startsWith("image/") ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={a.url}
                            alt={a.displayName ?? a.filename}
                            className="h-8 w-8 rounded object-cover"
                          />
                        ) : null}
                        {a.displayName ?? a.filename}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Logística */}
          {(lead.venueName || lead.eventDate || lead.expectedGuests) && (
            <div className="px-6 pb-6 pt-0">
              <div className="border-t border-slate-100 pt-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 mb-4">
                  Logística
                </p>
                <div className="grid grid-cols-2 gap-4">
                  {(lead.venueName || lead.venueAddress) && (
                    <div className="flex items-start gap-2.5 col-span-2">
                      <MapPin className="h-4 w-4 text-slate-900 mt-0.5 shrink-0" />
                      <div>
                        {lead.venueName && (
                          <p className="text-sm font-medium text-slate-800">
                            {lead.venueName}
                          </p>
                        )}
                        {lead.venueAddress && (
                          <p className="text-xs text-slate-700 mt-0.5">
                            {lead.venueAddress}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                  {lead.eventDate && (
                    <div className="flex items-start gap-2.5">
                      <Calendar className="h-4 w-4 text-slate-900 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-slate-900 font-medium">
                          Data do evento
                        </p>
                        <p className="text-sm text-slate-700 mt-0.5">
                          {fmt(lead.eventDate)}
                        </p>
                      </div>
                    </div>
                  )}
                  {lead.eventStartDate && (
                    <div className="flex items-start gap-2.5">
                      <Calendar className="h-4 w-4 text-slate-900 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-slate-900 font-medium">
                          Início do evento
                        </p>
                        <p className="text-sm text-slate-700 mt-0.5">
                          {fmt(lead.eventStartDate)}
                        </p>
                      </div>
                    </div>
                  )}
                  {lead.eventEndDate && (
                    <div className="flex items-start gap-2.5">
                      <Calendar className="h-4 w-4 text-slate-900 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-slate-900 font-medium">
                          Fim do evento
                        </p>
                        <p className="text-sm text-slate-700 mt-0.5">
                          {fmt(lead.eventEndDate)}
                        </p>
                      </div>
                    </div>
                  )}
                  {lead.setupDate && (
                    <div className="flex items-start gap-2.5">
                      <Calendar className="h-4 w-4 text-slate-900 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-slate-900 font-medium">
                          Montagem
                        </p>
                        <p className="text-sm text-slate-700 mt-0.5">
                          {fmt(lead.setupDate)}
                        </p>
                      </div>
                    </div>
                  )}
                  {lead.teardownDate && (
                    <div className="flex items-start gap-2.5">
                      <Calendar className="h-4 w-4 text-slate-900 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-slate-900 font-medium">
                          Desmontagem
                        </p>
                        <p className="text-sm text-slate-700 mt-0.5">
                          {fmt(lead.teardownDate)}
                        </p>
                      </div>
                    </div>
                  )}
                  {lead.expectedGuests && (
                    <div className="flex items-start gap-2.5">
                      <Users className="h-4 w-4 text-slate-900 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-slate-900 font-medium">
                          Convidados esperados
                        </p>
                        <p className="text-sm text-slate-700 mt-0.5">
                          {lead.expectedGuests.toLocaleString("pt-MZ")} pessoas
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Condicionantes */}
          {hasConditions && (
            <div className="px-6 pb-6 pt-0">
              <div className="border-t border-slate-100 pt-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 mb-3">
                  Condicionantes
                </p>
                <ul className="space-y-2">
                  {lead.conditions.map((c) => (
                    <li
                      key={c.id}
                      className="flex items-start gap-2 text-sm text-slate-700"
                    >
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span
                        className={
                          c.resolved ? "line-through text-slate-400" : ""
                        }
                      >
                        {c.description}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Propostas já criadas a partir deste pedido */}
          {lead.proposals.length > 0 && (
            <div className="px-6 pb-6 pt-0">
              <div className="border-t border-slate-100 pt-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 mb-3">
                  Propostas
                </p>
                <ul className="space-y-2">
                  {lead.proposals.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => router.push(`/admin/proposals/${p.id}`)}
                        className="flex items-center gap-2 text-sm text-primary hover:underline"
                      >
                        <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          {p.code}
                        </span>
                        v{p.version} — {p.status}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* ── Sidebar ── */}
        <div className="space-y-4">
          {/* Metadados */}
          <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4">
            <Meta label="Estado">
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusClasse}`}
              >
                {statusLabel}
              </span>
            </Meta>
            <Meta label="Prioridade">
              <span className={`text-sm ${prioClasse}`}>{prioLabel}</span>
            </Meta>
            {lead.eventType && (
              <Meta label="Tipo de evento">{lead.eventType}</Meta>
            )}
            <Meta label="Data desejada (cliente)">
              {fmt(lead.clientRequestedDate)}
            </Meta>
            <Meta label="Data prevista (empresa)">
              {fmt(lead.companyPlannedDate)}
            </Meta>
            <Meta label="Budget do Cliente">
              {fmtMzn(lead.estimatedBudgetMzn)}
            </Meta>
            <Meta label="Origem">
              {lead.source ? sourceLabels[lead.source] : "—"}
            </Meta>
            <Meta label="Responsável">{lead.owner?.name ?? "—"}</Meta>
            <Meta label="Criado em">{fmt(lead.createdAt)}</Meta>
          </div>

          {/* Notas internas */}
          {lead.notes && (
            <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 mb-3">
                Notas internas
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {lead.notes}
              </p>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={showConvertModal}
        title="Converter em proposta"
        message={`Converter o pedido "${lead.eventName}" numa nova proposta?`}
        confirmLabel="Converter"
        variant="success"
        loading={converting}
        onConfirm={converterEmProposta}
        onCancel={() => setShowConvertModal(false)}
      />
    </div>
  );
}
