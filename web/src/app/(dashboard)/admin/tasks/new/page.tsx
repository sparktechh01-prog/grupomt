"use client";

import {
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Layers,
  Search,
  Settings2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  FieldError,
  FieldInput,
  FieldLabel,
  FieldSelect,
  FieldTextarea,
} from "@/components/ui/form-fields";
import { listLeads } from "@/lib/leads-api";
import type { CalendarProject } from "@/lib/projects-api";
import { listProjects } from "@/lib/projects-api";
import { listProposals } from "@/lib/proposals-api";
import {
  createTask,
  type Priority,
  type TaskContextType,
} from "@/lib/tasks-api";
import type { LeadListItem, ProposalListItem, UserSummary } from "@/lib/types";
import { listUsers } from "@/lib/users-api";

// ── Steps ──────────────────────────────────────────────────────────────────

const STEPS = [
  { id: 1, label: "Contexto", icon: Layers },
  { id: 2, label: "Detalhes", icon: FileText },
  { id: 3, label: "Prioridade", icon: Settings2 },
] as const;

// ── Context type cards ──────────────────────────────────────────────────────

const CONTEXT_TYPES: {
  value: TaskContextType;
  label: string;
  description: string;
  icon: React.ElementType;
  color: string;
}[] = [
  {
    value: "PROJECT",
    label: "Projecto",
    description: "Tarefa associada a um projecto activo",
    icon: Briefcase,
    color: "border-cyan-200 bg-cyan-50 text-cyan-700",
  },
  {
    value: "PROPOSAL",
    label: "Proposta",
    description: "Tarefa ligada a uma proposta em curso",
    icon: FileText,
    color: "border-indigo-200 bg-indigo-50 text-indigo-700",
  },
  {
    value: "LEAD",
    label: "Lead / Pedido",
    description: "Tarefa relacionada com um pedido",
    icon: Layers,
    color: "border-violet-200 bg-violet-50 text-violet-700",
  },
];

// ── Form state ──────────────────────────────────────────────────────────────

interface FormState {
  contextType: TaskContextType;
  contextId: string;
  contextLabel: string; // human-readable, only for display
  title: string;
  description: string;
  assigneeId: string;
  dueDate: string;
  priority: Priority;
  requiresPhotoProof: boolean;
}

const INITIAL: FormState = {
  contextType: "PROJECT",
  contextId: "",
  contextLabel: "",
  title: "",
  description: "",
  assigneeId: "",
  dueDate: "",
  priority: "MEDIUM",
  requiresPhotoProof: false,
};

// ── Page ────────────────────────────────────────────────────────────────────

export default function NovaTarefaPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormState>(INITIAL);
  const [errors, setErrors] = useState<
    Partial<Record<keyof FormState, string>>
  >({});

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  function set<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function validate(): boolean {
    const errs: Partial<Record<keyof FormState, string>> = {};
    if (step === 1) {
      if (!form.contextId) errs.contextId = "Seleccione um contexto";
    }
    if (step === 2) {
      if (!form.title.trim()) errs.title = "O título é obrigatório";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function next() {
    if (validate()) setStep((s) => Math.min(3, s + 1));
  }
  function back() {
    setStep((s) => Math.max(1, s - 1));
  }

  async function submit() {
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const task = await createTask({
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        contextType: form.contextType,
        contextId: form.contextId,
        assigneeId: form.assigneeId || undefined,
        dueDate: form.dueDate || undefined,
        priority: form.priority,
        requiresPhotoProof: form.requiresPhotoProof || undefined,
      });
      router.push("/admin/tasks");
    } catch (e: unknown) {
      setSubmitError(e instanceof Error ? e.message : "Erro ao criar tarefa.");
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div>
        <button
          type="button"
          onClick={() => router.push("/admin/tasks")}
          className="mb-4 flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" /> Voltar às tarefas
        </button>
        <h1 className="text-xl font-semibold text-slate-900">Nova tarefa</h1>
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
                className={`text-xs font-medium whitespace-nowrap transition-colors ${step >= s.id ? "text-slate-700" : "text-slate-400"}`}
              >
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={`h-px flex-1 mx-3 mb-4 transition-colors ${step > s.id ? "bg-primary" : "bg-slate-200"}`}
              />
            )}
          </div>
        ))}
      </div>

      {/* Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
        {/* ── Step 1: Contexto ───────────────────────────────────────────── */}
        {step === 1 && <Step1Contexto form={form} errors={errors} set={set} />}

        {/* ── Step 2: Detalhes ───────────────────────────────────────────── */}
        {step === 2 && <Step2Detalhes form={form} errors={errors} set={set} />}

        {/* ── Step 3: Prioridade ─────────────────────────────────────────── */}
        {step === 3 && <Step3Prioridade form={form} set={set} />}

        {submitError && (
          <p className="mt-4 text-sm text-red-500">{submitError}</p>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={step === 1 ? () => router.push("/admin/tasks") : back}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />{" "}
          {step === 1 ? "Cancelar" : "Anterior"}
        </button>

        {step < 3 ? (
          <button
            type="button"
            onClick={next}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
          >
            Próximo <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={submitting}
            className="rounded-xl bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? "A criar…" : "Criar tarefa"}
          </button>
        )}
      </div>
    </div>
  );
}

// ── Step 1: Contexto ────────────────────────────────────────────────────────

function Step1Contexto({
  form,
  errors,
  set,
}: {
  form: FormState;
  errors: Partial<Record<keyof FormState, string>>;
  set: <K extends keyof FormState>(field: K, value: FormState[K]) => void;
}) {
  return (
    <div className="space-y-6">
      {/* Context type selector */}
      <div>
        <FieldLabel optional>Tipo de contexto</FieldLabel>
        <div className="grid grid-cols-3 gap-3 mt-1">
          {CONTEXT_TYPES.map((ct) => {
            const Icon = ct.icon;
            const selected = form.contextType === ct.value;
            return (
              <button
                key={ct.value}
                type="button"
                onClick={() => {
                  set("contextType", ct.value);
                  set("contextId", "");
                  set("contextLabel", "");
                }}
                className={`flex flex-col items-start gap-2 rounded-xl border-2 p-4 text-left transition-all ${
                  selected
                    ? `${ct.color} border-current`
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <Icon className="h-5 w-5" />
                <div>
                  <p className="text-sm font-semibold">{ct.label}</p>
                  <p className="text-xs opacity-70 mt-0.5 leading-snug">
                    {ct.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Context entity search */}
      <div>
        <FieldLabel>
          {form.contextType === "PROJECT" && "Seleccione o projecto"}
          {form.contextType === "PROPOSAL" && "Seleccione a proposta"}
          {form.contextType === "LEAD" && "Seleccione o pedido"}
        </FieldLabel>

        {form.contextType === "PROJECT" && (
          <ProjectSearch form={form} set={set} />
        )}
        {form.contextType === "PROPOSAL" && (
          <ProposalSearch form={form} set={set} />
        )}
        {form.contextType === "LEAD" && <LeadSearch form={form} set={set} />}

        <FieldError msg={errors.contextId} />
      </div>

      {/* Selected pill */}
      {form.contextId && (
        <div className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
          <Check className="h-4 w-4 text-primary shrink-0" />
          <p className="text-sm text-slate-700 flex-1">{form.contextLabel}</p>
          <button
            type="button"
            onClick={() => {
              set("contextId", "");
              set("contextLabel", "");
            }}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

// ── Project search ──────────────────────────────────────────────────────────

function ProjectSearch({
  form,
  set,
}: {
  form: FormState;
  set: <K extends keyof FormState>(f: K, v: FormState[K]) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CalendarProject[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      listProjects({ limit: 15 })
        .then((r) => {
          const q = query.toLowerCase();
          setResults(
            q
              ? r.data.filter(
                  (p) =>
                    p.name.toLowerCase().includes(q) ||
                    p.code.toLowerCase().includes(q),
                )
              : r.data.slice(0, 10),
          );
        })
        .catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  function select(p: CalendarProject) {
    set("contextId", p.id);
    set(
      "contextLabel",
      `${p.code} — ${p.name} (${p.client?.company ?? p.client?.name ?? ""})`,
    );
    setOpen(false);
    setQuery("");
  }

  if (form.contextId) return null;

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Pesquisar projecto por nome ou código…"
          className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        />
      </div>
      {open && results.length > 0 && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          {results.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => select(p)}
              className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors"
            >
              <span className="mt-0.5 rounded-md bg-cyan-50 px-1.5 py-0.5 text-xs font-mono font-semibold text-cyan-700 shrink-0">
                {p.code}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-800">
                  {p.name}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {p.client?.company ?? p.client?.name ?? "—"}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Proposal search ─────────────────────────────────────────────────────────

function ProposalSearch({
  form,
  set,
}: {
  form: FormState;
  set: <K extends keyof FormState>(f: K, v: FormState[K]) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProposalListItem[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    listProposals({ limit: 20 })
      .then((r) => {
        const q = query.toLowerCase();
        setResults(
          q
            ? r.data.filter(
                (p) =>
                  p.code.toLowerCase().includes(q) ||
                  p.title.toLowerCase().includes(q) ||
                  p.client.name.toLowerCase().includes(q),
              )
            : r.data.slice(0, 10),
        );
      })
      .catch(() => setResults([]));
  }, [query]);

  function select(p: ProposalListItem) {
    set("contextId", p.id);
    set(
      "contextLabel",
      `${p.code} — ${p.title} (${p.client.company ?? p.client.name})`,
    );
    setOpen(false);
    setQuery("");
  }

  if (form.contextId) return null;

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Pesquisar proposta por código, título ou cliente…"
          className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        />
      </div>
      {open && results.length > 0 && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          {results.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => select(p)}
              className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors"
            >
              <span className="mt-0.5 rounded-md bg-indigo-50 px-1.5 py-0.5 text-xs font-mono font-semibold text-indigo-700 shrink-0">
                {p.code}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-800">
                  {p.title}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {p.client?.company ?? p.client?.name ?? "—"}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Lead search ─────────────────────────────────────────────────────────────

function LeadSearch({
  form,
  set,
}: {
  form: FormState;
  set: <K extends keyof FormState>(f: K, v: FormState[K]) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<LeadListItem[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      listLeads({ search: query || undefined, limit: 10 })
        .then((r) => {
          setResults(r.data);
        })
        .catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    listLeads({ limit: 10 })
      .then((r) => setResults(r.data))
      .catch(() => {});
  }, []);

  function select(l: LeadListItem) {
    set("contextId", l.id);
    set(
      "contextLabel",
      `${l.code} — ${l.eventName} (${l.client.company ?? l.client.name})`,
    );
    setOpen(false);
    setQuery("");
  }

  if (form.contextId) return null;

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Pesquisar pedido por nome do evento ou código…"
          className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        />
      </div>
      {open && results.length > 0 && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          {results.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => select(l)}
              className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors"
            >
              <span className="mt-0.5 rounded-md bg-violet-50 px-1.5 py-0.5 text-xs font-mono font-semibold text-violet-700 shrink-0">
                {l.code}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-800">
                  {l.eventName}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {l.client.company ?? l.client.name}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Step 2: Detalhes ────────────────────────────────────────────────────────

function Step2Detalhes({
  form,
  errors,
  set,
}: {
  form: FormState;
  errors: Partial<Record<keyof FormState, string>>;
  set: <K extends keyof FormState>(field: K, value: FormState[K]) => void;
}) {
  const [users, setUsers] = useState<UserSummary[]>([]);

  useEffect(() => {
    listUsers({ limit: 100 })
      .then((r) => setUsers(r.data))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <FieldLabel>Título</FieldLabel>
        <FieldInput
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="Ex: Confirmar lista de convidados"
        />
        <FieldError msg={errors.title} />
      </div>

      <div>
        <FieldLabel optional>Descrição</FieldLabel>
        <FieldTextarea
          rows={3}
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="Detalhes adicionais sobre o que deve ser feito…"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <FieldLabel optional>Responsável</FieldLabel>
          <FieldSelect
            value={form.assigneeId}
            onChange={(e) => set("assigneeId", e.target.value)}
          >
            <option value="">Sem responsável</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </FieldSelect>
        </div>

        <div>
          <FieldLabel optional>Data limite</FieldLabel>
          <FieldInput
            type="date"
            value={form.dueDate}
            onChange={(e) => set("dueDate", e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}

// ── Step 3: Prioridade ──────────────────────────────────────────────────────

const PRIORITIES: {
  value: Priority;
  label: string;
  description: string;
  color: string;
}[] = [
  {
    value: "LOW",
    label: "Baixa",
    description: "Pode ser feita quando houver disponibilidade",
    color: "border-green-200 bg-green-50 text-green-700",
  },
  {
    value: "MEDIUM",
    label: "Média",
    description: "Prioridade normal, dentro do prazo habitual",
    color: "border-yellow-200 bg-yellow-50 text-yellow-700",
  },
  {
    value: "HIGH",
    label: "Alta",
    description: "Deve ser concluída em breve, antes de outras",
    color: "border-orange-200 bg-orange-50 text-orange-700",
  },
  {
    value: "URGENT",
    label: "Urgente",
    description: "Tarefa crítica, requer atenção imediata",
    color: "border-red-200 bg-red-50 text-red-700",
  },
];

function Step3Prioridade({
  form,
  set,
}: {
  form: FormState;
  set: <K extends keyof FormState>(field: K, value: FormState[K]) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <FieldLabel optional>Prioridade</FieldLabel>
        <div className="grid grid-cols-2 gap-3 mt-1">
          {PRIORITIES.map((p) => {
            const selected = form.priority === p.value;
            return (
              <button
                key={p.value}
                type="button"
                onClick={() => set("priority", p.value)}
                className={`flex flex-col gap-1 rounded-xl border-2 p-4 text-left transition-all ${
                  selected
                    ? `${p.color} border-current`
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <p className="text-sm font-semibold">{p.label}</p>
                <p className="text-xs opacity-70 leading-snug">
                  {p.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 hover:bg-slate-100 transition-colors">
          <input
            type="checkbox"
            checked={form.requiresPhotoProof}
            onChange={(e) => set("requiresPhotoProof", e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded accent-primary"
          />
          <div>
            <p className="text-sm font-medium text-slate-800">
              Solicitar prova fotográfica
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Mostra um campo para anexar foto como evidência. A conclusão
              continua possível sem fotografia.
            </p>
          </div>
        </label>
      </div>

      {/* Summary */}
      <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Resumo
        </p>
        <div className="space-y-1 text-sm text-slate-700">
          <p>
            <span className="text-slate-400">Contexto:</span>{" "}
            {form.contextLabel}
          </p>
          <p>
            <span className="text-slate-400">Título:</span> {form.title}
          </p>
          {form.description && (
            <p>
              <span className="text-slate-400">Descrição:</span>{" "}
              {form.description}
            </p>
          )}
          {form.dueDate && (
            <p>
              <span className="text-slate-400">Data limite:</span>{" "}
              {new Date(form.dueDate).toLocaleDateString("pt-MZ", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
