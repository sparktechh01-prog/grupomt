"use client";

import {
  AlertTriangle,
  ArrowLeft,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  TrendingUp,
  User,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

// ── Tipos ─────────────────────────────────────────────────────────────────

type CommunicationChannel =
  | "EMAIL"
  | "WHATSAPP"
  | "PHONE"
  | "MEETING"
  | "OTHER";

type Communication = {
  id: string;
  channel: CommunicationChannel;
  summary: string;
  occurredAt: string;
};

type Lead = {
  id: string;
  code: string;
  eventName: string;
  status: string;
  createdAt: string;
};

type ClientDetail = {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  nuit: string | null;
  lastContactAt: string | null;
  lowConversionAlert: boolean;
  conversionRatePct: number | null;
  notes: string | null;
  createdAt: string;
  tags: Array<{ id: string; tag: { id: string; name: string } }>;
  leads: Lead[];
  communications: Communication[];
};

// ── Helpers ───────────────────────────────────────────────────────────────

const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString("pt-MZ", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const CHANNEL_CONFIG: Record<
  CommunicationChannel,
  { label: string; className: string }
> = {
  EMAIL: { label: "Email", className: "bg-blue-50 text-blue-700" },
  WHATSAPP: { label: "WhatsApp", className: "bg-emerald-50 text-emerald-700" },
  PHONE: { label: "Telefone", className: "bg-slate-100 text-slate-600" },
  MEETING: { label: "Reunião", className: "bg-purple-50 text-purple-700" },
  OTHER: { label: "Outro", className: "bg-slate-100 text-slate-500" },
};

// ── Página ────────────────────────────────────────────────────────────────

export default function ClientDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [client, setClient] = useState<ClientDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<ClientDetail>(`/api/clients/${id}`)
      .then(setClient)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading)
    return (
      <div className="py-32 text-center text-sm text-slate-400">
        A carregar…
      </div>
    );
  if (error || !client) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-slate-400">
        <p className="text-sm">{error ?? "Cliente não encontrado."}</p>
        <button
          type="button"
          onClick={() => router.push("/admin/clients")}
          className="mt-4 text-sm text-primary hover:underline"
        >
          Voltar aos clientes
        </button>
      </div>
    );
  }

  const nConvertidos = client.leads.filter(
    (l) => l.status === "CONVERTED",
  ).length;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-4">
        <button
          type="button"
          onClick={() => router.push("/admin/clients")}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar aos clientes
        </button>
        <button
          type="button"
          onClick={() => router.push(`/admin/clients/${id}/edit`)}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <Pencil className="h-3.5 w-3.5" /> Editar
        </button>
      </div>

      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl font-semibold text-slate-900">
            {client.company ?? client.name}
          </h1>
          {client.lowConversionAlert && (
            <span className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-600">
              <AlertTriangle className="h-3 w-3" /> Baixa conversão
            </span>
          )}
        </div>
        {client.company && (
          <p className="text-sm text-slate-400 mt-0.5">{client.name}</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* ── Coluna principal (2/3) ── */}
        <div className="col-span-2 space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Pedidos", value: String(client.leads.length) },
              { label: "Convertidos", value: String(nConvertidos) },
              {
                label: "Taxa de conversão",
                value:
                  client.conversionRatePct != null
                    ? `${Math.round(client.conversionRatePct)}%`
                    : "—",
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4"
              >
                <p className="text-xs text-slate-400 uppercase tracking-wide">
                  {kpi.label}
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-900">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          {/* Pedidos */}
          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-slate-100 px-6 py-4">
              <TrendingUp className="h-4 w-4 text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-900">Pedidos</h2>
              <span className="ml-auto text-xs text-slate-400">
                {client.leads.length} pedidos
              </span>
            </div>
            {client.leads.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-slate-400">
                Nenhum pedido registado.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Código
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Evento
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Data
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Estado
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {client.leads.map((l) => (
                    <tr
                      key={l.id}
                      onClick={() => router.push(`/admin/orders/${l.id}`)}
                      className="hover:bg-slate-50/60 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-500">
                        {l.code}
                      </td>
                      <td className="px-6 py-3.5 font-medium text-slate-800">
                        {l.eventName}
                      </td>
                      <td className="px-6 py-3.5 text-slate-500">
                        {fmtDate(l.createdAt)}
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                          {l.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Comunicações */}
          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-slate-100 px-6 py-4">
              <MessageSquare className="h-4 w-4 text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-900">
                Histórico de comunicações
              </h2>
              <span className="ml-auto text-xs text-slate-400">
                {client.communications.length} registos
              </span>
            </div>
            {client.communications.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-slate-400">
                Nenhuma comunicação registada.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {client.communications.map((cm) => {
                  const cfg = CHANNEL_CONFIG[cm.channel] ?? {
                    label: cm.channel,
                    className: "bg-slate-100 text-slate-500",
                  };
                  return (
                    <div
                      key={cm.id}
                      className="flex items-start gap-4 px-6 py-4"
                    >
                      <span
                        className={`mt-0.5 inline-flex shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${cfg.className}`}
                      >
                        {cfg.label}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-700 leading-snug">
                          {cm.summary}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          {fmtDate(cm.occurredAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ── Sidebar (1/3) ── */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-4">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-900">Dados</h2>
            </div>
            <div className="space-y-3">
              {client.phone && (
                <div className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" />
                  <div>
                    <p className="text-xs text-slate-400">Telefone</p>
                    <p className="text-sm text-slate-700">{client.phone}</p>
                  </div>
                </div>
              )}
              {client.email && (
                <div className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" />
                  <div>
                    <p className="text-xs text-slate-400">Email</p>
                    <a
                      href={`mailto:${client.email}`}
                      className="text-sm text-primary hover:underline break-all"
                    >
                      {client.email}
                    </a>
                  </div>
                </div>
              )}
              {client.nuit && (
                <div>
                  <p className="text-xs text-slate-400">NUIT</p>
                  <p className="text-sm font-mono text-slate-700">
                    {client.nuit}
                  </p>
                </div>
              )}
              {client.lastContactAt && (
                <div>
                  <p className="text-xs text-slate-400">Último contacto</p>
                  <p className="text-sm text-slate-700">
                    {fmtDate(client.lastContactAt)}
                  </p>
                </div>
              )}
              {client.notes && (
                <div>
                  <p className="text-xs text-slate-400">Notas</p>
                  <p className="text-sm text-slate-600 leading-snug mt-0.5">
                    {client.notes}
                  </p>
                </div>
              )}
            </div>
            {client.tags.length > 0 && (
              <div>
                <p className="text-xs text-slate-400 mb-1.5">Tags</p>
                <div className="flex flex-wrap gap-1">
                  {client.tags.map((t) => (
                    <span
                      key={t.id}
                      className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
                    >
                      {t.tag.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Cliente desde
            </h2>
            <p className="text-sm text-slate-600">
              {fmtDate(client.createdAt)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
