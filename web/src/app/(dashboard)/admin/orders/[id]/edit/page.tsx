"use client";

import { Check, ChevronLeft } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  FieldError,
  FieldInput,
  FieldLabel,
  FieldSelect,
  FieldTextarea,
} from "@/components/ui/form-fields";
import { UserSearchCombobox } from "@/components/ui/user-search-combobox";
import { ApiError } from "@/lib/api";
import { listClients } from "@/lib/clients-api";
import { getLead, updateLead } from "@/lib/leads-api";
import { listSettingItems, type SettingListItem } from "@/lib/settings-api";
import type {
  ClientSummary,
  LeadSource,
  Priority,
  UserSummary,
} from "@/lib/types";
import { listUsers } from "@/lib/users-api";

interface FormData {
  clientId: string;
  clientName: string;
  category: string;
  eventName: string;
  eventType: string;
  briefing: string;
  requirements: string;
  requirementItemIds: string[];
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
  source: LeadSource | "";
  priority: Priority;
  ownerId: string;
  notes: string;
}

const EMPTY: FormData = {
  clientId: "",
  clientName: "",
  category: "",
  eventName: "",
  eventType: "",
  briefing: "",
  requirements: "",
  requirementItemIds: [],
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
  ownerId: "",
  notes: "",
};

export default function EditarPedidoPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>(
    {},
  );

  const [clientSearch, setClientSearch] = useState("");
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const clientRef = useRef<HTMLDivElement>(null);
  const [clientResults, setClientResults] = useState<ClientSummary[]>([]);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [categories, setCategories] = useState<SettingListItem[]>([]);
  const [eventTypes, setEventTypes] = useState<SettingListItem[]>([]);
  const [requirementItems, setRequirementItems] = useState<SettingListItem[]>(
    [],
  );

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    listUsers()
      .then((res) => setUsers(res.data))
      .catch(() => setUsers([]));
    listSettingItems("ORDER_CATEGORY")
      .then(setCategories)
      .catch(() => setCategories([]));
    listSettingItems("EVENT_TYPE")
      .then(setEventTypes)
      .catch(() => setEventTypes([]));
    listSettingItems("ORDER_REQUIREMENT_ITEM")
      .then(setRequirementItems)
      .catch(() => setRequirementItems([]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    getLead(id)
      .then((lead) => {
        if (cancelled) return;
        setForm({
          clientId: lead.client.id,
          clientName: lead.client.name,
          category: lead.category,
          eventName: lead.eventName,
          eventType: lead.eventType ?? "",
          briefing: lead.briefing,
          requirements: lead.requirements ?? "",
          requirementItemIds: lead.requirementItems.map((ri) => ri.itemId),
          venueName: lead.venueName ?? "",
          venueAddress: lead.venueAddress ?? "",
          eventDate: lead.eventDate?.slice(0, 10) ?? "",
          eventStartDate: lead.eventStartDate?.slice(0, 10) ?? "",
          eventEndDate: lead.eventEndDate?.slice(0, 10) ?? "",
          setupDate: lead.setupDate?.slice(0, 10) ?? "",
          teardownDate: lead.teardownDate?.slice(0, 10) ?? "",
          expectedGuests:
            lead.expectedGuests != null ? String(lead.expectedGuests) : "",
          clientRequestedDate: lead.clientRequestedDate?.slice(0, 10) ?? "",
          companyPlannedDate: lead.companyPlannedDate?.slice(0, 10) ?? "",
          estimatedBudgetMzn:
            lead.estimatedBudgetMzn != null
              ? String(lead.estimatedBudgetMzn)
              : "",
          source: lead.source ?? "",
          priority: lead.priority,
          ownerId: lead.owner?.id ?? "",
          notes: lead.notes ?? "",
        });
        setClientSearch(lead.client.name);
      })
      .catch((err) => {
        if (!cancelled)
          setLoadError(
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

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (clientRef.current && !clientRef.current.contains(e.target as Node))
        setShowClientDropdown(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    if (!clientSearch.trim() || clientSearch === form.clientName) {
      setClientResults([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      listClients(clientSearch)
        .then((res) => {
          if (!cancelled) setClientResults(res.data);
        })
        .catch(() => {});
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientSearch]);

  function set<K extends keyof FormData>(field: K, value: FormData[K]) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function selectClient(c: ClientSummary) {
    setForm((f) => ({ ...f, clientId: c.id, clientName: c.name }));
    setClientSearch(c.name);
    setShowClientDropdown(false);
  }

  function validate(): boolean {
    const errs: Partial<Record<keyof FormData, string>> = {};
    if (!form.clientId) errs.clientId = "Seleccione um cliente";
    if (!form.category) errs.category = "Seleccione a categoria";
    if (!form.eventName.trim()) errs.eventName = "Indique o nome do evento";
    if (!form.briefing.trim()) errs.briefing = "O briefing é obrigatório";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function submit() {
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await updateLead(id, {
        clientId: form.clientId,
        category: form.category,
        eventName: form.eventName,
        eventType: form.eventType || undefined,
        briefing: form.briefing,
        requirements: form.requirements || undefined,
        requirementItemIds: form.requirementItemIds,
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
        ownerId: form.ownerId || undefined,
        notes: form.notes || undefined,
      });
      router.push(`/admin/orders/${id}`);
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : "Erro ao guardar as alterações.",
      );
      setSubmitting(false);
    }
  }

  if (loading)
    return (
      <div className="py-32 text-center text-sm text-slate-400">
        A carregar pedido…
      </div>
    );

  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-slate-400">
        <p className="text-sm text-red-500">{loadError}</p>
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

  return (
    <div className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => router.push(`/admin/orders/${id}`)}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors mb-4"
        >
          <ChevronLeft className="h-4 w-4" /> Voltar ao pedido
        </button>
        <h1 className="text-xl font-semibold text-slate-900">Editar pedido</h1>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-5">
        <div>
          <FieldLabel>Cliente</FieldLabel>
          <div ref={clientRef} className="relative">
            <input
              type="text"
              value={clientSearch}
              onChange={(e) => {
                setClientSearch(e.target.value);
                setShowClientDropdown(true);
              }}
              onFocus={() => {
                if (clientSearch.trim()) setShowClientDropdown(true);
              }}
              placeholder="Pesquisar cliente…"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
            />
            {showClientDropdown && clientResults.length > 0 && (
              <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
                {clientResults.slice(0, 8).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onMouseDown={() => selectClient(c)}
                    className="w-full px-3 py-2.5 text-left text-sm hover:bg-slate-50 transition-colors text-slate-700"
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <FieldError msg={errors.clientId} />
        </div>

        <div>
          <FieldLabel>Nome do evento</FieldLabel>
          <FieldInput
            value={form.eventName}
            onChange={(e) => set("eventName", e.target.value)}
          />
          <FieldError msg={errors.eventName} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel>Categoria</FieldLabel>
            <FieldSelect
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
            >
              <option value="">Seleccionar…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.label}>
                  {c.label}
                </option>
              ))}
            </FieldSelect>
            <FieldError msg={errors.category} />
          </div>
          <div>
            <FieldLabel optional>Tipo de evento</FieldLabel>
            <FieldSelect
              value={form.eventType}
              onChange={(e) => set("eventType", e.target.value)}
            >
              <option value="">Seleccionar…</option>
              {eventTypes.map((t) => (
                <option key={t.id} value={t.label}>
                  {t.label}
                </option>
              ))}
            </FieldSelect>
          </div>
        </div>

        <div>
          <FieldLabel>Briefing</FieldLabel>
          <FieldTextarea
            rows={5}
            value={form.briefing}
            onChange={(e) => set("briefing", e.target.value)}
          />
          <FieldError msg={errors.briefing} />
        </div>

        <div>
          <FieldLabel optional>Requisitos específicos</FieldLabel>
          {requirementItems.length > 0 && (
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
                    onChange={() =>
                      set(
                        "requirementItemIds",
                        form.requirementItemIds.includes(item.id)
                          ? form.requirementItemIds.filter(
                              (id) => id !== item.id,
                            )
                          : [...form.requirementItemIds, item.id],
                      )
                    }
                    className="accent-primary"
                  />
                  {item.label}
                </label>
              ))}
            </div>
          )}
          <FieldTextarea
            rows={3}
            value={form.requirements}
            onChange={(e) => set("requirements", e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel optional>Nome do local</FieldLabel>
            <FieldInput
              value={form.venueName}
              onChange={(e) => set("venueName", e.target.value)}
            />
          </div>
          <div>
            <FieldLabel optional>Localização</FieldLabel>
            <FieldInput
              value={form.venueAddress}
              onChange={(e) => set("venueAddress", e.target.value)}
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

        <div className="grid grid-cols-3 gap-4">
          <div>
            <FieldLabel optional>Data do evento (legado)</FieldLabel>
            <FieldInput
              type="date"
              value={form.eventDate}
              onChange={(e) => set("eventDate", e.target.value)}
            />
          </div>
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

        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel optional>Convidados esperados</FieldLabel>
            <FieldInput
              type="number"
              min={0}
              value={form.expectedGuests}
              onChange={(e) => set("expectedGuests", e.target.value)}
            />
          </div>
          <div>
            <FieldLabel optional>Budget do Cliente (MZN)</FieldLabel>
            <FieldInput
              type="number"
              min={0}
              value={form.estimatedBudgetMzn}
              onChange={(e) => set("estimatedBudgetMzn", e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel optional>
              Data desejada pelo cliente para a proposta
            </FieldLabel>
            <FieldInput
              type="date"
              value={form.clientRequestedDate}
              onChange={(e) => set("clientRequestedDate", e.target.value)}
            />
          </div>
          <div>
            <FieldLabel optional>
              Data prevista pela empresa para entrega
            </FieldLabel>
            <FieldInput
              type="date"
              value={form.companyPlannedDate}
              onChange={(e) => set("companyPlannedDate", e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel optional>Origem do pedido</FieldLabel>
            <FieldSelect
              value={form.source}
              onChange={(e) => set("source", e.target.value as LeadSource)}
            >
              <option value="">Seleccionar…</option>
              <option value="PHONE">Telefone</option>
              <option value="EMAIL">Email</option>
              <option value="REFERRAL">Referência</option>
              <option value="SOCIAL">Redes sociais</option>
              <option value="WEBSITE">Website</option>
              <option value="EVENTO">Evento</option>
              <option value="OUTRO">Outro</option>
            </FieldSelect>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel optional>Responsável</FieldLabel>
            <UserSearchCombobox
              users={users}
              value={form.ownerId}
              onChange={(v) => set("ownerId", v)}
            />
          </div>
          <div>
            <FieldLabel>Prioridade</FieldLabel>
            <FieldSelect
              value={form.priority}
              onChange={(e) => set("priority", e.target.value as Priority)}
            >
              <option value="LOW">Baixa</option>
              <option value="MEDIUM">Média</option>
              <option value="HIGH">Alta</option>
              <option value="URGENT">Urgente</option>
            </FieldSelect>
          </div>
        </div>

        <div>
          <FieldLabel optional>Notas internas</FieldLabel>
          <FieldTextarea
            rows={3}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
        </div>
      </div>

      {submitError && (
        <div
          className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
          role="alert"
        >
          {submitError}
        </div>
      )}

      <div className="flex items-center justify-between pb-6">
        <button
          type="button"
          onClick={() => router.push(`/admin/orders/${id}`)}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" /> Cancelar
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={submitting}
          className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60 transition-colors"
        >
          <Check className="h-4 w-4" />{" "}
          {submitting ? "A guardar…" : "Guardar alterações"}
        </button>
      </div>
    </div>
  );
}
