"use client";

import {
  Building2,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  FieldError,
  FieldInput,
  FieldLabel,
  FieldTextarea,
} from "@/components/ui/form-fields";
import {
  MultiFileUpload,
  type PendingAttachment,
} from "@/components/ui/multi-file-upload";
import { ApiError } from "@/lib/api";
import { createClient, listClients } from "@/lib/clients-api";
import { createLead, uploadLeadAttachment } from "@/lib/leads-api";
import { listSettingItems, type SettingListItem } from "@/lib/settings-api";
import type { ClientKind, ClientSummary } from "@/lib/types";

// ── Types ──────────────────────────────────────────────────────────────────

type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

interface FormData {
  clientId: string;
  category: string;
  eventName: string;
  eventType: string;
  briefing: string;
  requirements: string;
  requirementItemIds: string[];
  conditions: string[];
  venueName: string;
  venueAddress: string;
  eventDate: string;
  eventStartDate: string;
  eventEndDate: string;
  setupDate: string;
  teardownDate: string;
  expectedGuests: string;
  clientRequestedDate: string;
  companyPlannedDate: string;
  estimatedBudgetMzn: string;
  source: string;
  priority: Priority;
  notes: string;
}

// ── Steps ──────────────────────────────────────────────────────────────────

const STEPS = [
  { id: 1, label: "Identificação", icon: Building2 },
  { id: 2, label: "Detalhes", icon: FileText },
  { id: 3, label: "Logística", icon: Calendar },
  { id: 4, label: "Comercial", icon: Target },
] as const;

// ── Page ───────────────────────────────────────────────────────────────────

const INITIAL: FormData = {
  clientId: "",
  category: "",
  eventName: "",
  eventType: "",
  briefing: "",
  requirements: "",
  requirementItemIds: [],
  conditions: [],
  venueName: "",
  venueAddress: "",
  eventDate: "",
  eventStartDate: "",
  eventEndDate: "",
  setupDate: "",
  teardownDate: "",
  expectedGuests: "",
  clientRequestedDate: "",
  companyPlannedDate: "",
  estimatedBudgetMzn: "",
  source: "",
  priority: "MEDIUM",
  notes: "",
};

export default function NovoPedidoPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormData>(INITIAL);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>(
    {},
  );

  // Client search
  const [clientSearch, setClientSearch] = useState("");
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const clientRef = useRef<HTMLDivElement>(null);
  const [clientResults, setClientResults] = useState<ClientSummary[]>([]);

  // Criação de cliente inline
  const [showNewClient, setShowNewClient] = useState(false);
  const [newClientType, setNewClientType] =
    useState<ClientKind>("PESSOA_SINGULAR");
  const [newClientName, setNewClientName] = useState("");
  const [newClientCompany, setNewClientCompany] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [creatingClient, setCreatingClient] = useState(false);
  const [newClientError, setNewClientError] = useState<string | null>(null);

  // Settings items
  const [categories, setCategories] = useState<SettingListItem[]>([]);
  const [eventTypes, setEventTypes] = useState<SettingListItem[]>([]);
  const [defConditions, setDefConditions] = useState<SettingListItem[]>([]);
  const [requirementItems, setRequirementItems] = useState<SettingListItem[]>(
    [],
  );

  // Condition input
  const [conditionInput, setConditionInput] = useState("");

  // Anexos do briefing
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);

  // Submissão
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (clientRef.current && !clientRef.current.contains(e.target as Node)) {
        setShowClientDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    listSettingItems("ORDER_CATEGORY")
      .then(setCategories)
      .catch(() => setCategories([]));
    listSettingItems("EVENT_TYPE")
      .then(setEventTypes)
      .catch(() => setEventTypes([]));
    listSettingItems("DEFAULT_CONDITION")
      .then(setDefConditions)
      .catch(() => setDefConditions([]));
    listSettingItems("ORDER_REQUIREMENT_ITEM")
      .then(setRequirementItems)
      .catch(() => setRequirementItems([]));
  }, []);

  useEffect(() => {
    if (!clientSearch.trim()) {
      setClientResults([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      listClients(clientSearch)
        .then((res) => {
          if (!cancelled) setClientResults(res.data);
        })
        .catch(() => {
          if (!cancelled) setClientResults([]);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [clientSearch]);

  const MAX_VISIBLE = 8;
  const filteredClients = clientResults.slice(0, MAX_VISIBLE);
  const hiddenCount = clientResults.length - filteredClients.length;

  function selectClient(c: ClientSummary) {
    setForm((f) => ({ ...f, clientId: c.id }));
    setClientSearch(c.clientType === "EMPRESA" ? c.company || c.name : c.name);
    setShowClientDropdown(false);
    setErrors((e) => ({ ...e, clientId: undefined }));
  }

  async function submitNewClient() {
    setNewClientError(null);
    if (!newClientName.trim() || !newClientEmail.trim()) {
      setNewClientError("Nome e email são obrigatórios.");
      return;
    }
    if (newClientType === "EMPRESA" && !newClientCompany.trim()) {
      setNewClientError("O nome da empresa é obrigatório.");
      return;
    }
    setCreatingClient(true);
    try {
      const client = await createClient({
        clientType: newClientType,
        name: newClientName.trim(),
        company: newClientCompany.trim() || undefined,
        email: newClientEmail.trim(),
        phone: newClientPhone.trim() || undefined,
      });
      selectClient(client);
      setShowNewClient(false);
      setNewClientName("");
      setNewClientCompany("");
      setNewClientEmail("");
      setNewClientPhone("");
    } catch (err) {
      setNewClientError(
        err instanceof ApiError ? err.message : "Erro ao criar o cliente.",
      );
    } finally {
      setCreatingClient(false);
    }
  }

  function set<K extends keyof FormData>(field: K, value: FormData[K]) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function toggleRequirementItem(itemId: string) {
    setForm((f) => ({
      ...f,
      requirementItemIds: f.requirementItemIds.includes(itemId)
        ? f.requirementItemIds.filter((id) => id !== itemId)
        : [...f.requirementItemIds, itemId],
    }));
  }

  function addCondition() {
    const trimmed = conditionInput.trim();
    if (!trimmed) return;
    setForm((f) => ({ ...f, conditions: [...f.conditions, trimmed] }));
    setConditionInput("");
  }

  function removeCondition(i: number) {
    setForm((f) => ({
      ...f,
      conditions: f.conditions.filter((_, idx) => idx !== i),
    }));
  }

  function validate(): boolean {
    const errs: Partial<Record<keyof FormData, string>> = {};
    if (step === 1) {
      if (!form.clientId) errs.clientId = "Seleccione um cliente";
      if (!form.category) errs.category = "Seleccione a categoria";
      if (!form.eventName.trim()) errs.eventName = "Indique o nome do evento";
    }
    if (step === 2) {
      if (!form.briefing.trim()) errs.briefing = "O briefing é obrigatório";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function next() {
    if (validate()) setStep((s) => Math.min(4, s + 1));
  }
  function back() {
    setStep((s) => Math.max(1, s - 1));
  }

  async function submit() {
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const lead = await createLead({
        clientId: form.clientId,
        category: form.category,
        eventName: form.eventName,
        eventType: (form.eventType || undefined) as string | undefined,
        briefing: form.briefing,
        requirements: form.requirements || undefined,
        requirementItemIds: form.requirementItemIds.length
          ? form.requirementItemIds
          : undefined,
        expectedGuests: form.expectedGuests
          ? Number(form.expectedGuests)
          : undefined,
        venueName: form.venueName || undefined,
        venueAddress: form.venueAddress || undefined,
        eventDate: form.eventDate || undefined,
        eventStartDate: form.eventStartDate || undefined,
        eventEndDate: form.eventEndDate || undefined,
        setupDate: form.setupDate || undefined,
        teardownDate: form.teardownDate || undefined,
        clientRequestedDate: form.clientRequestedDate || undefined,
        companyPlannedDate: form.companyPlannedDate || undefined,
        estimatedBudgetMzn: form.estimatedBudgetMzn
          ? Number(form.estimatedBudgetMzn)
          : undefined,
        priority: form.priority,
        source: form.source || undefined,
        notes: form.notes || undefined,
        conditions: form.conditions.length
          ? form.conditions.map((description) => ({ description }))
          : undefined,
      });

      if (attachments.length) {
        await Promise.all(
          attachments.map((a) =>
            uploadLeadAttachment(lead.id, a.file, a.displayName),
          ),
        );
      }

      router.push(`/admin/orders/${lead.id}`);
    } catch (err) {
      setSubmitError(
        err instanceof ApiError ? err.message : "Erro ao criar o pedido.",
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 max-w-full">
      {/* Breadcrumb */}
      <div>
        <button
          type="button"
          onClick={() => router.push("/admin/orders")}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors mb-4"
        >
          <ChevronLeft className="h-4 w-4" /> Voltar aos pedidos
        </button>
        <h1 className="text-xl font-semibold text-slate-900">Novo pedido</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Preencha os dados passo a passo.
        </p>
      </div>

      {/* Step indicator */}
      <div className="flex items-start">
        {STEPS.map((s, i) => (
          <div key={s.id} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-all ${
                  step > s.id
                    ? "bg-primary text-white"
                    : step === s.id
                      ? "bg-primary text-white shadow-[0_0_0_4px_rgba(32,148,60,0.15)]"
                      : "bg-slate-100 text-slate-400"
                }`}
              >
                {step > s.id ? <Check className="h-3.5 w-3.5" /> : s.id}
              </div>
              <span
                className={`text-xs font-medium whitespace-nowrap transition-colors ${
                  step >= s.id ? "text-slate-700" : "text-slate-400"
                }`}
              >
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={`h-px flex-1 mx-3 mb-4 transition-colors ${
                  step > s.id ? "bg-primary" : "bg-slate-200"
                }`}
              />
            )}
          </div>
        ))}
      </div>

      {/* Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
        {/* ── Step 1: Identificação ─────────────────────────────────────── */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <FieldLabel>Cliente</FieldLabel>
              <div ref={clientRef} className="relative">
                <input
                  type="text"
                  data-testid="order-client-search"
                  value={clientSearch}
                  onChange={(e) => {
                    setClientSearch(e.target.value);
                    setShowClientDropdown(true);
                    if (!e.target.value)
                      setForm((f) => ({ ...f, clientId: "" }));
                  }}
                  onFocus={() => {
                    if (clientSearch.trim()) setShowClientDropdown(true);
                  }}
                  placeholder="Pesquisar pessoa ou empresa…"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
                />
                {showClientDropdown && filteredClients.length > 0 && (
                  <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
                    {filteredClients.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onMouseDown={() => selectClient(c)}
                        className={`w-full px-3 py-2.5 text-left text-sm hover:bg-slate-50 transition-colors ${
                          form.clientId === c.id
                            ? "bg-primary/5 text-primary font-medium"
                            : "text-slate-700"
                        }`}
                      >
                        {c.clientType === "EMPRESA"
                          ? c.company || c.name
                          : c.name}
                        <span className="ml-2 text-xs text-slate-400">
                          {c.clientType === "EMPRESA" ? "Empresa" : "Pessoa"}
                        </span>
                      </button>
                    ))}
                    {hiddenCount > 0 && (
                      <div className="px-3 py-2 text-xs text-slate-400 border-t border-slate-100 bg-slate-50">
                        + {hiddenCount} resultado{hiddenCount !== 1 ? "s" : ""}{" "}
                        — continue a escrever para filtrar
                      </div>
                    )}
                  </div>
                )}
                {showClientDropdown &&
                  clientResults.length === 0 &&
                  clientSearch.trim() && (
                    <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg px-3 py-3 text-sm text-slate-400">
                      Nenhum cliente encontrado
                    </div>
                  )}
              </div>
              <FieldError
                data-testid="order-error-clientId"
                msg={errors.clientId}
              />
              <button
                type="button"
                data-testid="order-toggle-new-client"
                onClick={() => setShowNewClient((v) => !v)}
                className="mt-2 flex items-center gap-1.5 text-xs text-primary hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />{" "}
                {showNewClient ? "Cancelar novo cliente" : "Criar novo cliente"}
              </button>

              {showNewClient && (
                <div
                  data-testid="order-new-client-form"
                  className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="grid grid-cols-2 gap-3">
                    {(["PESSOA_SINGULAR", "EMPRESA"] as ClientKind[]).map(
                      (kind) => (
                        <button
                          key={kind}
                          type="button"
                          data-testid={`order-client-kind-${kind}`}
                          onClick={() => setNewClientType(kind)}
                          className={`rounded-lg border-2 px-3 py-2 text-sm font-medium transition-all ${
                            newClientType === kind
                              ? "border-primary bg-primary/5 text-primary"
                              : "border-slate-200 bg-white text-slate-600"
                          }`}
                        >
                          {kind === "PESSOA_SINGULAR"
                            ? "Pessoa Singular"
                            : "Empresa"}
                        </button>
                      ),
                    )}
                  </div>
                  <FieldInput
                    data-testid="order-new-client-name"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    placeholder={
                      newClientType === "EMPRESA"
                        ? "Nome do contacto"
                        : "Nome da pessoa"
                    }
                  />
                  {newClientType === "EMPRESA" && (
                    <FieldInput
                      data-testid="order-new-client-company"
                      value={newClientCompany}
                      onChange={(e) => setNewClientCompany(e.target.value)}
                      placeholder="Nome da empresa"
                    />
                  )}
                  <FieldInput
                    data-testid="order-new-client-email"
                    type="email"
                    value={newClientEmail}
                    onChange={(e) => setNewClientEmail(e.target.value)}
                    placeholder="Email"
                  />
                  <FieldInput
                    data-testid="order-new-client-phone"
                    value={newClientPhone}
                    onChange={(e) => setNewClientPhone(e.target.value)}
                    placeholder="Telefone (opcional)"
                  />
                  {newClientError && (
                    <p
                      data-testid="order-new-client-error"
                      className="text-xs text-red-500"
                    >
                      {newClientError}
                    </p>
                  )}
                  <button
                    type="button"
                    data-testid="order-new-client-submit"
                    onClick={submitNewClient}
                    disabled={creatingClient}
                    className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60 transition-colors"
                  >
                    {creatingClient ? "A criar…" : "Criar e seleccionar"}
                  </button>
                </div>
              )}
            </div>

            <div>
              <FieldLabel>Nome do evento</FieldLabel>
              <FieldInput
                data-testid="order-event-name"
                value={form.eventName}
                onChange={(e) => set("eventName", e.target.value)}
                placeholder="Ex: Gala Anual BCI 2026"
              />
              <FieldError
                data-testid="order-error-eventName"
                msg={errors.eventName}
              />
            </div>

            <div>
              <FieldLabel>Categoria</FieldLabel>
              {categories.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Nenhuma categoria configurada. Adicione categorias em
                  Definições → Pipeline.
                </p>
              ) : (
                <div
                  className="flex flex-wrap gap-2"
                  data-testid="order-categories"
                >
                  {categories.map((cat) => {
                    const selected = form.category === cat.label;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        data-testid={`order-category-${cat.label}`}
                        onClick={() => set("category", cat.label)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-all ${
                          selected
                            ? "border-primary bg-primary/8 text-primary"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${selected ? "bg-primary" : "bg-slate-300"}`}
                        />
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              )}
              <FieldError
                data-testid="order-error-category"
                msg={errors.category}
              />
            </div>
          </div>
        )}

        {/* ── Step 2: Detalhes ──────────────────────────────────────────── */}
        {step === 2 && (
          <div className="space-y-5">
            {eventTypes.length > 0 && (
              <div>
                <FieldLabel optional>Tipo de evento</FieldLabel>
                <div className="flex flex-wrap gap-2">
                  {eventTypes.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        set(
                          "eventType",
                          form.eventType === t.label ? "" : t.label,
                        )
                      }
                      className={`rounded-lg border px-3 py-2 text-xs font-medium text-center transition-colors ${
                        form.eventType === t.label
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-slate-200 text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <FieldLabel>Briefing</FieldLabel>
              <FieldTextarea
                data-testid="order-briefing"
                rows={6}
                value={form.briefing}
                onChange={(e) => set("briefing", e.target.value)}
                placeholder="Descreva o pedido com o máximo de detalhe — contexto, expectativas, referências…"
              />
              <FieldError
                data-testid="order-error-briefing"
                msg={errors.briefing}
              />
              <div className="mt-3">
                <FieldLabel optional>Anexos do briefing</FieldLabel>
                <MultiFileUpload
                  files={attachments}
                  onChange={setAttachments}
                  emptyLabel="Nenhum anexo do briefing."
                />
              </div>
            </div>

            <div>
              <FieldLabel optional>Requisitos específicos</FieldLabel>
              {requirementItems.length > 0 ? (
                <div className="flex flex-wrap gap-2 mb-2">
                  {requirementItems.map((item) => (
                    <label
                      key={item.id}
                      className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                        form.requirementItemIds.includes(item.id)
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-slate-200 text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={form.requirementItemIds.includes(item.id)}
                        onChange={() => toggleRequirementItem(item.id)}
                        className="accent-primary"
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 mb-2">
                  Nenhum item configurado. Adicione itens em Definições →
                  Pipeline.
                </p>
              )}
              <FieldTextarea
                rows={2}
                value={form.requirements}
                onChange={(e) => set("requirements", e.target.value)}
                placeholder="Notas complementares (opcional)…"
              />
            </div>

            <div>
              <FieldLabel optional>Condicionantes</FieldLabel>
              {defConditions.length > 0 && form.conditions.length === 0 && (
                <div className="mb-3">
                  <p className="text-xs text-slate-400 mb-2">
                    Sugestões (clique para adicionar):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {defConditions.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            conditions: [...f.conditions, c.label],
                          }))
                        }
                        className="rounded-lg border border-dashed border-slate-300 px-2.5 py-1 text-xs text-slate-500 hover:border-primary hover:text-primary transition-colors"
                      >
                        + {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {form.conditions.length > 0 && (
                <ul className="mb-3 space-y-2">
                  {form.conditions.map((c, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                    >
                      <span>{c}</span>
                      <button
                        type="button"
                        onClick={() => removeCondition(i)}
                        className="text-slate-400 hover:text-red-500 transition-colors shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex gap-2">
                <FieldInput
                  value={conditionInput}
                  onChange={(e) => setConditionInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCondition();
                    }
                  }}
                  placeholder="Ex: Confirmação do espaço com a câmara municipal…"
                />
                <button
                  type="button"
                  onClick={addCondition}
                  className="shrink-0 flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <Plus className="h-4 w-4" /> Adicionar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Step 3: Logística ─────────────────────────────────────────── */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel optional>Nome do local</FieldLabel>
                <FieldInput
                  value={form.venueName}
                  onChange={(e) => set("venueName", e.target.value)}
                  placeholder="Ex: Hotel Polana"
                />
              </div>
              <div>
                <FieldLabel optional>Localização</FieldLabel>
                <FieldInput
                  value={form.venueAddress}
                  onChange={(e) => set("venueAddress", e.target.value)}
                  placeholder="Ex: Av. Julius Nyerere, Maputo"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel optional>Data de início do evento</FieldLabel>
                <FieldInput
                  type="date"
                  value={form.eventStartDate}
                  onChange={(e) => set("eventStartDate", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel optional>Data de fim do evento</FieldLabel>
                <FieldInput
                  type="date"
                  value={form.eventEndDate}
                  onChange={(e) => set("eventEndDate", e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel optional>Montagem</FieldLabel>
                <FieldInput
                  type="date"
                  value={form.setupDate}
                  onChange={(e) => set("setupDate", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel optional>Desmontagem</FieldLabel>
                <FieldInput
                  type="date"
                  value={form.teardownDate}
                  onChange={(e) => set("teardownDate", e.target.value)}
                />
              </div>
            </div>

            <div className="max-w-xs">
              <FieldLabel optional>Convidados esperados</FieldLabel>
              <FieldInput
                type="number"
                min={0}
                value={form.expectedGuests}
                onChange={(e) => set("expectedGuests", e.target.value)}
                placeholder="Ex: 300"
              />
            </div>
          </div>
        )}

        {/* ── Step 4: Comercial ──────────────────────────────────────────── */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3">
                Prazos da proposta
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <FieldLabel optional>Data desejada pelo cliente</FieldLabel>
                  <FieldInput
                    type="date"
                    value={form.clientRequestedDate}
                    onChange={(e) => set("clientRequestedDate", e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel optional>Data prevista de entrega</FieldLabel>
                  <FieldInput
                    type="date"
                    value={form.companyPlannedDate}
                    onChange={(e) => set("companyPlannedDate", e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3">
                Comercial
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <FieldLabel optional>Budget do Cliente (MZN)</FieldLabel>
                  <FieldInput
                    type="number"
                    min={0}
                    value={form.estimatedBudgetMzn}
                    onChange={(e) => set("estimatedBudgetMzn", e.target.value)}
                    placeholder="Ex: 500 000"
                  />
                </div>
                <div>
                  <FieldLabel optional>Origem do pedido</FieldLabel>
                  <select
                    value={form.source}
                    onChange={(e) => set("source", e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Seleccionar…</option>
                    <option value="WEBSITE">Website</option>
                    <option value="REFERRAL">Referência</option>
                    <option value="PHONE">Telefone</option>
                    <option value="EMAIL">Email</option>
                    <option value="SOCIAL">Redes sociais</option>
                    <option value="EVENTO">Evento</option>
                    <option value="OUTRO">Outro</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <FieldLabel>Prioridade</FieldLabel>
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    { value: "LOW", label: "Baixa", color: "text-slate-500" },
                    {
                      value: "MEDIUM",
                      label: "Média",
                      color: "text-amber-500",
                    },
                    { value: "HIGH", label: "Alta", color: "text-orange-500" },
                    {
                      value: "URGENT",
                      label: "Urgente",
                      color: "text-red-600",
                    },
                  ] as { value: Priority; label: string; color: string }[]
                ).map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => set("priority", p.value)}
                    className={`rounded-lg border py-2.5 text-xs font-semibold text-center transition-colors ${
                      form.priority === p.value
                        ? "border-primary bg-primary/5 text-primary"
                        : `border-slate-200 ${p.color} hover:border-slate-300`
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <FieldLabel optional>Notas internas</FieldLabel>
              <FieldTextarea
                rows={3}
                value={form.notes}
                onChange={(e) => set("notes", e.target.value)}
                placeholder="Observações adicionais para a equipa…"
              />
            </div>
          </div>
        )}
      </div>

      {submitError && (
        <div
          className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
          role="alert"
        >
          {submitError}
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between pb-6">
        <button
          type="button"
          onClick={step === 1 ? () => router.push("/admin/orders") : back}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          {step === 1 ? "Cancelar" : "Anterior"}
        </button>

        {step < 4 ? (
          <button
            type="button"
            data-testid="order-next"
            onClick={next}
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
          >
            Próximo <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            data-testid="order-submit"
            onClick={submit}
            disabled={submitting}
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60 transition-colors"
          >
            <Check className="h-4 w-4" />{" "}
            {submitting ? "A guardar…" : "Guardar pedido"}
          </button>
        )}
      </div>
    </div>
  );
}
