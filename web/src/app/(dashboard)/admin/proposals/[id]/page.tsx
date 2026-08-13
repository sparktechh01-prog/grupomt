"use client";

import {
  Check,
  ChevronLeft,
  FileSpreadsheet,
  FileText,
  Paperclip,
  Plus,
  Send,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import {
  FieldInput,
  FieldLabel,
  FieldSelect,
} from "@/components/ui/form-fields";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { ApiError } from "@/lib/api";
import { listCatalogItems } from "@/lib/catalog-api";
import { exportProposalToExcel } from "@/lib/export-proposal";
import {
  acceptProposal,
  deleteProposalAttachment,
  getProposal,
  markProposalExecuting,
  rejectProposal,
  replaceProposalLines,
  sendProposal,
  updateProposalFinancial,
  updateProposalTechnical,
  uploadProposalAttachment,
} from "@/lib/proposals-api";
import { listSettingItems, type SettingListItem } from "@/lib/settings-api";
import type {
  CatalogItem,
  ProposalDetail,
  ProposalLine,
  ProposalSectionStatus,
  ProposalStatus,
} from "@/lib/types";

function CatalogItemPicker({
  catalog,
  value,
  disabled,
  onSelect,
}: {
  catalog: CatalogItem[];
  value: string | null | undefined;
  disabled?: boolean;
  onSelect: (catalogItemId: string) => void;
}) {
  const selected = catalog.find((c) => c.id === value);
  const [search, setSearch] = useState(selected?.name ?? "");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearch(selected?.name ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const filtered = search.trim()
    ? catalog
        .filter((c) =>
          c.name.toLowerCase().includes(search.trim().toLowerCase()),
        )
        .slice(0, 8)
    : catalog.slice(0, 8);

  return (
    <div ref={ref} className="relative">
      <input
        type="text"
        disabled={disabled}
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Pesquisar artigo do catálogo…"
        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-50 disabled:text-slate-400"
      />
      {open && !disabled && (
        <div className="absolute z-20 mt-1 w-64 rounded-lg border border-slate-200 bg-white shadow-lg overflow-hidden max-h-64 overflow-y-auto">
          <button
            type="button"
            onMouseDown={() => {
              onSelect("");
              setSearch("");
              setOpen(false);
            }}
            className="w-full px-3 py-2 text-left text-xs text-slate-500 hover:bg-slate-50 border-b border-slate-100"
          >
            Linha avulsa (sem catálogo)
          </button>
          {filtered.map((c) => (
            <button
              key={c.id}
              type="button"
              onMouseDown={() => {
                onSelect(c.id);
                setSearch(c.name);
                setOpen(false);
              }}
              className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50"
            >
              {c.name}{" "}
              <span className="text-slate-400">
                {c.ownership === "EXTERNAL" ? "· Externo" : "· Interno"}
              </span>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="px-3 py-2 text-xs text-slate-400">
              Nenhum artigo encontrado
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const statusConfig: Record<ProposalStatus, { label: string; classe: string }> =
  {
    NAO_ENVIADA: {
      label: "Não Enviada",
      classe: "bg-slate-100 text-slate-500",
    },
    EM_PREPARACAO: {
      label: "Em Preparação",
      classe: "bg-amber-50 text-amber-600",
    },
    ENVIADA: { label: "Enviada", classe: "bg-blue-50 text-blue-600" },
    EM_EXECUCAO: {
      label: "Em Execução",
      classe: "bg-indigo-50 text-indigo-600",
    },
    REVERTIDA: { label: "Revertida", classe: "bg-red-50 text-red-600" },
    APROVADA: { label: "Aprovada", classe: "bg-green-50 text-green-700" },
  };

const sectionConfig: Record<
  ProposalSectionStatus,
  { label: string; classe: string }
> = {
  DRAFT: { label: "Rascunho", classe: "bg-slate-100 text-slate-400" },
  IN_PROGRESS: { label: "Em curso", classe: "bg-amber-50 text-amber-600" },
  FINALIZED: { label: "Finalizada", classe: "bg-emerald-50 text-emerald-700" },
};

function fmtMzn(val: number | null | undefined) {
  if (val === null || val === undefined) return "—";
  return new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    minimumFractionDigits: 0,
  }).format(val);
}

function emptyLine(): ProposalLine {
  return {
    catalogItemId: null,
    description: "",
    quantity: 1,
    unit: "un",
    unitCostMzn: 0,
    unitPriceMzn: 0,
  };
}

export default function PropostaDetalhe() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [proposal, setProposal] = useState<ProposalDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [tab, setTab] = useState<"technical" | "financial" | "documents">(
    "technical",
  );
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingName, setPendingName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modais de confirmação
  const [sendConfirm, setSendConfirm] = useState(false);
  const [rejectConfirm, setRejectConfirm] = useState(false);
  const [acceptConfirm, setAcceptConfirm] = useState(false);
  const [rejectReasonItemId, setRejectReasonItemId] = useState("");
  const [rejectionReasons, setRejectionReasons] = useState<SettingListItem[]>(
    [],
  );

  useEffect(() => {
    listSettingItems("REJECTION_REASON")
      .then(setRejectionReasons)
      .catch(() => setRejectionReasons([]));
  }, []);

  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [technicalItems, setTechnicalItems] = useState<SettingListItem[]>([]);

  // ── Estado local — Técnica ──────────────────────────────────────────────
  const [tech, setTech] = useState({
    scopeDescription: "",
    technicalRequirements: "",
    equipmentNotes: "",
    staffNotes: "",
    status: "DRAFT" as ProposalSectionStatus,
    itemIds: [] as string[],
  });

  useEffect(() => {
    listSettingItems("TECHNICAL_REQUIREMENT_ITEM")
      .then(setTechnicalItems)
      .catch(() => setTechnicalItems([]));
  }, []);

  // ── Estado local — Financeira ────────────────────────────────────────────
  const [lines, setLines] = useState<ProposalLine[]>([]);
  const [fin, setFin] = useState({
    discountPct: "",
    taxPct: "",
    paymentTermType: "SPLIT" as
      | "FULL_UPFRONT"
      | "SPLIT"
      | "ON_DELIVERY"
      | "CUSTOM",
    paymentTermsDescription: "",
    depositPct: "",
    status: "DRAFT" as ProposalSectionStatus,
  });

  useEffect(() => {
    listCatalogItems()
      .then((res) => setCatalog(res.data))
      .catch(() => setCatalog([]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getProposal(id)
      .then((data) => {
        if (cancelled) return;
        hydrate(data);
      })
      .catch((err) => {
        if (!cancelled)
          setError(
            err instanceof Error ? err.message : "Erro ao carregar proposta.",
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function hydrate(data: ProposalDetail) {
    // Normaliza campos que a API pode omitir — garante arrays nunca undefined
    const normalized: ProposalDetail = {
      ...data,
      attachments: data.attachments ?? [],
    };
    setProposal(normalized);
    if (normalized.technical) {
      setTech({
        scopeDescription: normalized.technical.scopeDescription ?? "",
        technicalRequirements: normalized.technical.technicalRequirements ?? "",
        equipmentNotes: normalized.technical.equipmentNotes ?? "",
        staffNotes: normalized.technical.staffNotes ?? "",
        status: normalized.technical.status,
        itemIds: (normalized.technical.items ?? [])
          .filter((i) => i.checked)
          .map((i) => i.itemId),
      });
    }
    if (normalized.financial) {
      setLines(
        normalized.financial.lines?.length ? normalized.financial.lines : [],
      );
      setFin({
        discountPct:
          normalized.financial.discountPct != null
            ? String(normalized.financial.discountPct)
            : "",
        taxPct:
          normalized.financial.taxPct != null
            ? String(normalized.financial.taxPct)
            : "",
        paymentTermType: normalized.financial.paymentTermType,
        paymentTermsDescription:
          normalized.financial.paymentTermsDescription ?? "",
        depositPct:
          normalized.financial.depositPct != null
            ? String(normalized.financial.depositPct)
            : "",
        status: normalized.financial.status,
      });
    }
  }

  const isEditable =
    !proposal?.isLocked &&
    (proposal?.status === "NAO_ENVIADA" ||
      proposal?.status === "EM_PREPARACAO");

  // Itens já marcados na proposta (ex: herdados do pedido de origem) que não
  // pertencem à lista configurada de TECHNICAL_REQUIREMENT_ITEM continuam a
  // aparecer aqui, para não "desaparecerem" itens seleccionados no pedido.
  const checklistDisplayItems = [
    ...technicalItems,
    ...(proposal?.technical?.items ?? [])
      .filter(
        (ti) => ti.checked && !technicalItems.some((t) => t.id === ti.itemId),
      )
      .map((ti) => ({
        id: ti.itemId,
        label: ti.item?.label ?? ti.itemId,
        category: "TECHNICAL_REQUIREMENT_ITEM" as const,
        sortOrder: 0,
        createdAt: "",
      })),
  ];

  // Guardar alterações — grava técnica, linhas e condições financeiras de uma
  // vez, sempre como rascunho. O único estado "enviado" é accionado por
  // handleSend(); isto nunca notifica o cliente.
  async function saveAll() {
    setBusy(true);
    setActionError(null);
    try {
      const linesPayload = lines.map((l, i) => ({
        catalogItemId: l.catalogItemId || undefined,
        description: l.description,
        quantity: Number(l.quantity),
        unit: l.unit || "un",
        unitCostMzn: Number(l.unitCostMzn),
        unitPriceMzn: Number(l.unitPriceMzn),
        sortOrder: i,
      }));
      await updateProposalTechnical(id, tech);
      await replaceProposalLines(id, linesPayload);
      await updateProposalFinancial(id, {
        discountPct: fin.discountPct ? Number(fin.discountPct) : undefined,
        taxPct: fin.taxPct ? Number(fin.taxPct) : undefined,
        paymentTermType: fin.paymentTermType,
        paymentTermsDescription: fin.paymentTermsDescription || undefined,
        depositPct: fin.depositPct ? Number(fin.depositPct) : undefined,
        status: fin.status,
      });
      hydrate(await getProposal(id));
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Erro ao guardar as alterações.",
      );
    } finally {
      setBusy(false);
    }
  }

  function updateLine(i: number, patch: Partial<ProposalLine>) {
    setLines((prev) =>
      prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)),
    );
  }

  function selectCatalogItem(i: number, catalogItemId: string) {
    if (!catalogItemId) {
      updateLine(i, { catalogItemId: null });
      return;
    }
    const item = catalog.find((c) => c.id === catalogItemId);
    if (!item) return;
    updateLine(i, {
      catalogItemId: item.id,
      description: item.name,
      unit: item.unit,
      unitCostMzn: item.baseCostMzn,
      unitPriceMzn: item.basePriceMzn,
    });
  }

  async function handleSend() {
    setBusy(true);
    setActionError(null);
    try {
      await sendProposal(id);
      setSendConfirm(false);
      hydrate(await getProposal(id));
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Erro ao enviar a proposta.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleAccept() {
    setBusy(true);
    setActionError(null);
    try {
      await acceptProposal(id);
      setAcceptConfirm(false);
      hydrate(await getProposal(id));
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Erro ao aceitar a proposta.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleReject() {
    if (!rejectReasonItemId) return;
    setBusy(true);
    setActionError(null);
    try {
      await rejectProposal(id, rejectReasonItemId);
      setRejectConfirm(false);
      setRejectReasonItemId("");
      hydrate(await getProposal(id));
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Erro ao reverter a proposta.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkExecuting() {
    setBusy(true);
    setActionError(null);
    try {
      await markProposalExecuting(id);
      hydrate(await getProposal(id));
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Erro ao marcar como em execução.",
      );
    } finally {
      setBusy(false);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPendingFile(file);
    setPendingName(file.name.replace(/\.[^.]+$/, ""));
  }

  function cancelPendingUpload() {
    setPendingFile(null);
    setPendingName("");
  }

  async function confirmUpload() {
    if (!pendingFile) return;
    setUploading(true);
    setActionError(null);
    try {
      await uploadProposalAttachment(
        id,
        pendingFile,
        pendingName.trim() || undefined,
      );
      hydrate(await getProposal(id));
      setPendingFile(null);
      setPendingName("");
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Erro ao enviar o documento.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteAttachment(attachmentId: string) {
    if (!window.confirm("Remover este documento da proposta?")) return;
    setActionError(null);
    try {
      await deleteProposalAttachment(id, attachmentId);
      hydrate(await getProposal(id));
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Erro ao remover o documento.",
      );
    }
  }

  if (loading)
    return (
      <div className="py-32 text-center text-sm text-slate-400">
        A carregar proposta…
      </div>
    );

  if (error || !proposal) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-slate-400">
        <p className="text-sm text-red-500">
          {error ?? "Proposta não encontrada."}
        </p>
        <button
          type="button"
          onClick={() => router.push("/admin/proposals")}
          className="mt-4 text-sm text-primary hover:underline"
        >
          Voltar à lista
        </button>
      </div>
    );
  }

  const { label: stLabel, classe: stClasse } = statusConfig[proposal.status];
  const previewSubtotal = lines.reduce(
    (sum, l) => sum + Number(l.quantity || 0) * Number(l.unitPriceMzn || 0),
    0,
  );

  return (
    <div className="space-y-6">
      {/* Topo */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.push("/admin/proposals")}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" /> Voltar a lista de propostas
        </button>
        <div className="flex items-center gap-2">
          <a
            href={`/api/proposals/${id}/pdf`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <FileText className="h-3.5 w-3.5" /> Exportar PDF
          </a>
          <button
            type="button"
            onClick={() => exportProposalToExcel(proposal)}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Exportar Excel
          </button>
          {(proposal.status === "NAO_ENVIADA" ||
            proposal.status === "EM_PREPARACAO") && (
            <button
              type="button"
              onClick={() => setSendConfirm(true)}
              disabled={busy}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60 transition-colors"
            >
              <Send className="h-3.5 w-3.5" /> Enviar ao cliente
            </button>
          )}
          {proposal.status === "ENVIADA" && (
            <>
              <button
                type="button"
                onClick={() => setRejectConfirm(true)}
                disabled={busy}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60 transition-colors"
              >
                <ThumbsDown className="h-3.5 w-3.5" /> Reverter
              </button>
              <button
                type="button"
                onClick={() => setAcceptConfirm(true)}
                disabled={busy}
                className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60 transition-colors"
              >
                <ThumbsUp className="h-3.5 w-3.5" /> Aprovar e converter em
                projecto
              </button>
            </>
          )}
          {proposal.status === "APROVADA" && (
            <button
              type="button"
              onClick={handleMarkExecuting}
              disabled={busy}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              Marcar como Em Execução
            </button>
          )}
        </div>
      </div>

      {actionError && (
        <div
          className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
          role="alert"
        >
          {actionError}
        </div>
      )}

      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
            {proposal.code}
          </span>
          {proposal.version > 1 && (
            <span className="text-xs text-slate-400">v{proposal.version}</span>
          )}
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${stClasse}`}
          >
            {stLabel}
          </span>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
              proposal.category === "EVENTO"
                ? "bg-blue-50 text-blue-600"
                : "bg-purple-50 text-purple-600"
            }`}
          >
            {proposal.category === "EVENTO" ? "Evento" : "Branding"}
          </span>
          {proposal.convertedProjectId && (
            <button
              type="button"
              onClick={() =>
                router.push(`/admin/projects/${proposal.convertedProjectId}`)
              }
              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              <Check className="h-3 w-3" /> Ver projecto
            </button>
          )}
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 leading-tight">
            {proposal.title}
          </h1>
          <p className="text-base text-slate-500 mt-1">
            {proposal.client.name}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200">
        {(["technical", "financial", "documents"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t
                ? "border-primary text-primary"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {t === "technical"
              ? "Técnica"
              : t === "financial"
                ? "Financeira"
                : "Documentos"}
          </button>
        ))}
      </div>

      {tab !== "documents" && !isEditable ? (
        <p className="text-xs text-slate-400">
          Esta proposta já não está em rascunho — as secções técnica e
          financeira ficam só de leitura.
        </p>
      ) : (
        tab !== "documents" && (
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-400">
              As alterações ficam sempre em rascunho até clicar em "Enviar ao
              cliente".
            </p>
            <button
              type="button"
              onClick={saveAll}
              disabled={busy}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              <Check className="h-3.5 w-3.5" />{" "}
              {busy ? "A guardar…" : "Guardar alterações"}
            </button>
          </div>
        )
      )}

      {/* ── Técnica ────────────────────────────────────────────────────── */}
      {tab === "technical" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-5">
          <div>
            <FieldLabel optional>Descrição do âmbito</FieldLabel>
            <RichTextEditor
              value={tech.scopeDescription}
              onChange={(html) =>
                setTech((f) => ({ ...f, scopeDescription: html }))
              }
              disabled={!isEditable}
              minRows={4}
            />
          </div>
          <div>
            <FieldLabel>Requisitos técnicos (checklist)</FieldLabel>
            {checklistDisplayItems.length > 0 ? (
              <div className="flex flex-wrap gap-2 mb-3">
                {checklistDisplayItems.map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      isEditable
                        ? "cursor-pointer"
                        : "cursor-not-allowed opacity-70"
                    } ${
                      tech.itemIds.includes(item.id)
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={!isEditable}
                      checked={tech.itemIds.includes(item.id)}
                      onChange={() =>
                        setTech((f) => ({
                          ...f,
                          itemIds: f.itemIds.includes(item.id)
                            ? f.itemIds.filter((id) => id !== item.id)
                            : [...f.itemIds, item.id],
                        }))
                      }
                      className="accent-primary"
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 mb-3">
                Nenhum item configurado. Adicione itens em Definições →
                Pipeline.
              </p>
            )}
            <FieldLabel optional>Notas técnicas complementares</FieldLabel>
            <RichTextEditor
              value={tech.technicalRequirements}
              onChange={(html) =>
                setTech((f) => ({ ...f, technicalRequirements: html }))
              }
              disabled={!isEditable}
              minRows={4}
            />
          </div>
          <div>
            <FieldLabel optional>Notas de equipamento</FieldLabel>
            <RichTextEditor
              value={tech.equipmentNotes}
              onChange={(html) =>
                setTech((f) => ({ ...f, equipmentNotes: html }))
              }
              disabled={!isEditable}
              minRows={3}
            />
          </div>
          <div>
            <FieldLabel optional>Notas de equipa</FieldLabel>
            <RichTextEditor
              value={tech.staffNotes}
              onChange={(html) => setTech((f) => ({ ...f, staffNotes: html }))}
              disabled={!isEditable}
              minRows={3}
            />
          </div>
          <div className="max-w-xs">
            <FieldLabel>Estado da secção técnica</FieldLabel>
            <FieldSelect
              disabled={!isEditable}
              value={tech.status}
              onChange={(e) =>
                setTech((f) => ({
                  ...f,
                  status: e.target.value as ProposalSectionStatus,
                }))
              }
            >
              <option value="DRAFT">Rascunho</option>
              <option value="IN_PROGRESS">Em curso</option>
              <option value="FINALIZED">Finalizada</option>
            </FieldSelect>
          </div>
        </div>
      )}

      {/* ── Financeira ─────────────────────────────────────────────────── */}
      {tab === "financial" && (
        <div className="space-y-4">
          {/* Linhas */}
          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60">
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-slate-400">
                    ARTIGO DE CATÁLOGO
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-slate-400">
                    DESCRIÇÃO
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-slate-400 w-20">
                    QTD
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-slate-400 w-24">
                    UNID.
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-slate-400 w-32">
                    CUSTO UNIT.
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-slate-400 w-32">
                    PREÇO UNIT.
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-slate-400 w-32">
                    TOTAL
                  </th>
                  <th className="px-2 py-2.5 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lines.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-sm text-slate-400"
                    >
                      Sem linhas. Adicione produtos, equipamentos ou a prestação
                      de serviço.
                    </td>
                  </tr>
                ) : (
                  lines.map((l, i) => (
                    <tr key={l.id ?? `new-${i}`}>
                      <td className="px-4 py-2">
                        <CatalogItemPicker
                          catalog={catalog}
                          value={l.catalogItemId}
                          disabled={!isEditable}
                          onSelect={(catalogItemId) =>
                            selectCatalogItem(i, catalogItemId)
                          }
                        />
                      </td>
                      <td className="px-4 py-2">
                        <FieldInput
                          disabled={!isEditable}
                          value={l.description}
                          onChange={(e) =>
                            updateLine(i, { description: e.target.value })
                          }
                          placeholder="Ex: Prestação de serviço"
                          className="h-9"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <FieldInput
                          disabled={!isEditable}
                          type="number"
                          min={0.01}
                          step="0.01"
                          value={l.quantity}
                          onChange={(e) =>
                            updateLine(i, { quantity: Number(e.target.value) })
                          }
                          className="h-9"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <FieldInput
                          disabled={!isEditable}
                          value={l.unit}
                          onChange={(e) =>
                            updateLine(i, { unit: e.target.value })
                          }
                          className="h-9"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <FieldInput
                          disabled={!isEditable}
                          type="number"
                          min={0}
                          step="0.01"
                          value={l.unitCostMzn}
                          onChange={(e) =>
                            updateLine(i, {
                              unitCostMzn: Number(e.target.value),
                            })
                          }
                          className="h-9"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <FieldInput
                          disabled={!isEditable}
                          type="number"
                          min={0}
                          step="0.01"
                          value={l.unitPriceMzn}
                          onChange={(e) =>
                            updateLine(i, {
                              unitPriceMzn: Number(e.target.value),
                            })
                          }
                          className="h-9"
                        />
                      </td>
                      <td className="px-4 py-2 text-sm font-medium text-slate-700">
                        {fmtMzn(
                          Number(l.quantity || 0) * Number(l.unitPriceMzn || 0),
                        )}
                      </td>
                      <td className="px-2 py-2">
                        {isEditable && (
                          <button
                            type="button"
                            onClick={() =>
                              setLines((prev) =>
                                prev.filter((_, idx) => idx !== i),
                              )
                            }
                            className="text-slate-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {isEditable && (
              <div className="flex gap-2 border-t border-slate-100 px-4 py-3">
                <button
                  type="button"
                  onClick={() => setLines((prev) => [...prev, emptyLine()])}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" /> Adicionar linha
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLines((prev) => [
                      ...prev,
                      { ...emptyLine(), description: "Prestação de serviço" },
                    ])
                  }
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" /> Adicionar prestação de
                  serviço
                </button>
              </div>
            )}
          </div>

          {/* Resumo financeiro */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-2.5 max-w-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 mb-1">
              Resumo
            </p>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Subtotal (linhas actuais)</span>
              <span className="font-medium text-slate-700">
                {fmtMzn(previewSubtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Subtotal guardado</span>
              <span className="font-medium text-slate-700">
                {fmtMzn(proposal.financial?.subtotalMzn)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm pt-2 border-t border-slate-100">
              <span className="text-slate-900 font-semibold">
                Total guardado
              </span>
              <span className="font-semibold text-slate-900">
                {fmtMzn(proposal.financial?.totalMzn)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Margem</span>
              <span className="text-slate-500">
                {proposal.financial?.marginPct != null
                  ? `${proposal.financial.marginPct}%`
                  : "—"}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 pt-1">
              Os totais guardados são recalculados pelo servidor sempre que
              gravar as linhas.
            </p>
            <span className="inline-block rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-700">
              Valores apresentados sem IVA
            </span>
          </div>
        </div>
      )}

      {/* ── Documentos ─────────────────────────────────────────────────── */}
      {tab === "documents" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <p className="text-sm text-slate-500">
              Contratos, orçamentos, referências e outros ficheiros ligados a
              esta proposta.
            </p>
            {!pendingFile && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60 transition-colors shrink-0"
                >
                  <Upload className="h-3.5 w-3.5" /> Carregar documento
                </button>
              </>
            )}
          </div>

          {pendingFile && (
            <div className="mx-6 mt-4 rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <Paperclip className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="flex-1 text-xs text-slate-500 truncate">
                  {pendingFile.name}
                </span>
                <button
                  type="button"
                  onClick={cancelPendingUpload}
                  className="text-slate-400 hover:text-red-500 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={pendingName}
                onChange={(e) => setPendingName(e.target.value)}
                placeholder="Nome do documento…"
                className="w-full h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={cancelPendingUpload}
                  className="flex-1 h-8 rounded-lg border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirmUpload}
                  disabled={uploading}
                  className="flex-1 h-8 rounded-lg bg-primary text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50 transition-colors"
                >
                  {uploading ? "A carregar…" : "Confirmar"}
                </button>
              </div>
            </div>
          )}

          {(proposal.attachments?.length ?? 0) === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-400">
              Sem documentos.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {(proposal.attachments ?? []).map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between px-6 py-3"
                >
                  <a
                    href={
                      a.url.startsWith("http")
                        ? a.url
                        : `${process.env.NEXT_PUBLIC_API_ORIGIN}${a.url}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 text-sm text-slate-700 hover:text-primary transition-colors min-w-0"
                  >
                    <Paperclip className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">
                      {a.displayName ?? a.filename}
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDeleteAttachment(a.id)}
                    className="text-slate-400 hover:text-red-500 transition-colors shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* ── Modais de confirmação ────────────────────────────────────────── */}
      <ConfirmModal
        open={sendConfirm}
        title="Enviar proposta ao cliente?"
        message="Depois de enviada, as secções técnica e financeira ficam bloqueadas para edição. Esta acção fica registada no histórico."
        confirmLabel="Sim, enviar ao cliente"
        variant="default"
        loading={busy}
        onConfirm={handleSend}
        onCancel={() => {
          if (!busy) setSendConfirm(false);
        }}
      />

      <ConfirmModal
        open={acceptConfirm}
        title="Aceitar e converter em projecto?"
        message="Esta acção não pode ser desfeita. Um projecto será criado a partir desta proposta."
        confirmLabel="Sim, aceitar"
        variant="success"
        loading={busy}
        onConfirm={handleAccept}
        onCancel={() => {
          if (!busy) setAcceptConfirm(false);
        }}
      />

      {/* Modal rejeição — com campo de motivo */}
      {rejectConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          aria-modal="true"
          role="dialog"
        >
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => {
              if (!busy) {
                setRejectConfirm(false);
                setRejectReasonItemId("");
              }
            }}
          />
          <div className="relative w-full max-w-md rounded-2xl bg-white shadow-xl ring-1 ring-slate-200/80 animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 space-y-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50">
                <ThumbsDown className="h-5 w-5 text-red-600" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">
                Reverter proposta?
              </h2>
              <p className="text-sm text-slate-500">
                Seleccione o motivo. Esta informação ficará registada no
                histórico da proposta.
              </p>
              <div className="space-y-2">
                {rejectionReasons.length > 0 ? (
                  rejectionReasons.map((r) => (
                    <label
                      key={r.id}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm cursor-pointer transition-colors ${
                        rejectReasonItemId === r.id
                          ? "border-red-400 bg-red-50 text-red-700"
                          : "border-slate-200 text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="rejectReasonItemId"
                        checked={rejectReasonItemId === r.id}
                        onChange={() => setRejectReasonItemId(r.id)}
                        className="accent-red-600"
                      />
                      {r.label}
                    </label>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">
                    Nenhum motivo configurado. Adicione motivos em Definições →
                    Pipeline.
                  </p>
                )}
              </div>
              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (!busy) {
                      setRejectConfirm(false);
                      setRejectReasonItemId("");
                    }
                  }}
                  disabled={busy}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleReject}
                  disabled={busy || !rejectReasonItemId}
                  className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 transition-colors"
                >
                  {busy ? "A processar…" : "Reverter proposta"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
