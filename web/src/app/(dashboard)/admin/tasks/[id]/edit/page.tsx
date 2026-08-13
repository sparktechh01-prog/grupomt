"use client";

import { ChevronLeft } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  FieldError,
  FieldInput,
  FieldLabel,
  FieldSelect,
  FieldTextarea,
} from "@/components/ui/form-fields";
import { getTask, type Priority, type Task, updateTask } from "@/lib/tasks-api";
import type { UserSummary } from "@/lib/types";
import { listUsers } from "@/lib/users-api";

const CONTEXT_LABEL: Record<string, string> = {
  LEAD: "Lead",
  PROPOSAL: "Proposta",
  PROJECT: "Projecto",
};

// ── Page ────────────────────────────────────────────────────────────────────

export default function EditTaskPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [task, setTask] = useState<Task | null>(null);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<Priority>("MEDIUM");
  const [requiresPhotoProof, setRequiresPhotoProof] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<{ title?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      getTask(id),
      listUsers({ limit: 100 }).catch(() => ({
        data: [] as UserSummary[],
        total: 0,
        page: 1,
        limit: 100,
      })),
    ])
      .then(([t, u]) => {
        setTask(t);
        setUsers(u.data);
        setTitle(t.title);
        setDescription(t.description ?? "");
        setAssigneeId(t.assignee?.id ?? "");
        setDueDate(t.dueDate ? t.dueDate.slice(0, 10) : "");
        setPriority(t.priority);
        setRequiresPhotoProof(t.requiresPhotoProof);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs: { title?: string } = {};
    if (!title.trim()) errs.title = "O título é obrigatório";
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      await updateTask(id, {
        title: title.trim(),
        description: description.trim() || null,
        assigneeId: assigneeId || null,
        dueDate: dueDate || null,
        priority,
        requiresPhotoProof,
      });
      router.push("/admin/tasks");
    } catch (e: unknown) {
      setSubmitError(e instanceof Error ? e.message : "Erro ao guardar.");
      setSubmitting(false);
    }
  }

  if (loading)
    return (
      <div className="py-32 text-center text-sm text-slate-400">
        A carregar…
      </div>
    );
  if (error || !task) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-slate-400">
        <p className="text-sm">{error ?? "Tarefa não encontrada."}</p>
        <button
          type="button"
          onClick={() => router.push("/admin/tasks")}
          className="mt-4 text-sm text-primary hover:underline"
        >
          Voltar às tarefas
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div>
        <button
          type="button"
          onClick={() => router.push("/admin/tasks")}
          className="mb-3 flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" /> Voltar às tarefas
        </button>
        <h1 className="text-xl font-semibold text-slate-900">Editar tarefa</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Contexto:{" "}
          <span className="font-medium text-slate-600">
            {CONTEXT_LABEL[task.contextType]}
          </span>{" "}
          — apenas o título, descrição, responsável, data e prioridade podem ser
          alterados.
        </p>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-5"
      >
        <div>
          <FieldLabel>Título</FieldLabel>
          <FieldInput
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setFieldErrors((err) => ({ ...err, title: undefined }));
            }}
            placeholder="Ex: Confirmar lista de convidados"
          />
          <FieldError msg={fieldErrors.title} />
        </div>

        <div>
          <FieldLabel optional>Descrição</FieldLabel>
          <FieldTextarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detalhes adicionais…"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel optional>Responsável</FieldLabel>
            <FieldSelect
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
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
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>

        <div>
          <FieldLabel optional>Prioridade</FieldLabel>
          <FieldSelect
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
          >
            <option value="LOW">Baixa</option>
            <option value="MEDIUM">Média</option>
            <option value="HIGH">Alta</option>
            <option value="URGENT">Urgente</option>
          </FieldSelect>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 hover:bg-slate-100 transition-colors">
          <input
            type="checkbox"
            checked={requiresPhotoProof}
            onChange={(e) => setRequiresPhotoProof(e.target.checked)}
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

        {submitError && <p className="text-sm text-red-500">{submitError}</p>}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.push("/admin/tasks")}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? "A guardar…" : "Guardar alterações"}
          </button>
        </div>
      </form>
    </div>
  );
}
