"use client";

import {
  Camera,
  Check,
  ExternalLink,
  Kanban,
  Link as LinkIcon,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  addPhotoProof,
  deleteTask,
  getTask,
  listTasks,
  type Priority,
  type Task,
  type TaskContextType,
  type TaskStatus,
  updateTaskStatus,
} from "@/lib/tasks-api";

type ViewMode = "table" | "kanban";

import { ConfirmModal } from "@/components/ui/confirm-modal";

// ── Config ──────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string }> = {
  TODO: { label: "Por fazer", color: "bg-slate-100 text-slate-600" },
  IN_PROGRESS: { label: "Em progresso", color: "bg-blue-50 text-blue-600" },
  DONE: { label: "Concluída", color: "bg-emerald-50 text-emerald-600" },
  CANCELLED: { label: "Cancelada", color: "bg-red-50 text-red-500" },
};

const PRIORITY_CONFIG: Record<Priority, { label: string; color: string }> = {
  LOW: { label: "Baixa", color: "bg-green-50 text-green-600" },
  MEDIUM: { label: "Média", color: "bg-yellow-50 text-yellow-700" },
  HIGH: { label: "Alta", color: "bg-orange-50 text-orange-600" },
  URGENT: { label: "Urgente", color: "bg-red-50 text-red-600" },
};

const CONTEXT_CONFIG: Record<
  TaskContextType,
  { label: string; color: string; path: string }
> = {
  LEAD: {
    label: "Lead",
    color: "bg-violet-50 text-violet-600",
    path: "/admin/orders",
  },
  PROPOSAL: {
    label: "Proposta",
    color: "bg-indigo-50 text-indigo-600",
    path: "/admin/proposals",
  },
  PROJECT: {
    label: "Projecto",
    color: "bg-cyan-50 text-cyan-600",
    path: "/admin/projects",
  },
};

const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  TODO: "IN_PROGRESS",
  IN_PROGRESS: "DONE",
  DONE: "TODO",
  CANCELLED: "TODO",
};

const NEXT_LABEL: Record<TaskStatus, string> = {
  TODO: "Iniciar",
  IN_PROGRESS: "Concluir",
  DONE: "Reabrir",
  CANCELLED: "Reabrir",
};

// ── Page ────────────────────────────────────────────────────────────────────

export default function AdminTasksPage() {
  const router = useRouter();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [view, setView] = useState<ViewMode>("table");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "">("");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "">("");
  const [contextTypeFilter, setContextTypeFilter] = useState<
    TaskContextType | ""
  >("");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingTasks, setTogglingTasks] = useState<Set<string>>(new Set());

  const fetchTasks = useCallback(() => {
    setLoading(true);
    setError(null);
    listTasks({
      status: statusFilter || undefined,
      priority: priorityFilter || undefined,
      contextType: contextTypeFilter || undefined,
      limit: 50,
    })
      .then((res) => {
        setTasks(res.data);
        setTotal(res.total);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [statusFilter, priorityFilter, contextTypeFilter]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTask(deleteTarget);
      setDeleteTarget(null);
      if (selectedId === deleteTarget) setSelectedId(null);
      fetchTasks();
    } finally {
      setDeleting(false);
    }
  }

  function isOverdue(task: Task) {
    return (
      !!task.dueDate &&
      task.status !== "DONE" &&
      new Date(task.dueDate) < new Date()
    );
  }

  async function handleToggleDone(task: Task) {
    if (togglingTasks.has(task.id)) return;
    setTogglingTasks((prev) => new Set(prev).add(task.id));
    try {
      const nextStatus = task.status === "DONE" ? "TODO" : "DONE";
      const updated = await updateTaskStatus(task.id, nextStatus);
      setTasks((prev) =>
        prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)),
      );
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao actualizar estado.");
    } finally {
      setTogglingTasks((prev) => {
        const s = new Set(prev);
        s.delete(task.id);
        return s;
      });
    }
  }

  async function handleCancelTask(task: Task) {
    if (togglingTasks.has(task.id)) return;
    setTogglingTasks((prev) => new Set(prev).add(task.id));
    try {
      const nextStatus = task.status === "CANCELLED" ? "TODO" : "CANCELLED";
      const updated = await updateTaskStatus(task.id, nextStatus);
      setTasks((prev) =>
        prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)),
      );
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao actualizar estado.");
    } finally {
      setTogglingTasks((prev) => {
        const s = new Set(prev);
        s.delete(task.id);
        return s;
      });
    }
  }

  const visible = search.trim()
    ? tasks.filter((t) => t.title.toLowerCase().includes(search.toLowerCase()))
    : tasks;

  return (
    <div className="space-y-5">
      {/* Filters + action */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por título…"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as TaskStatus | "")}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        >
          <option value="">Todos os estados</option>
          {(Object.keys(STATUS_CONFIG) as TaskStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_CONFIG[s].label}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as Priority | "")}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        >
          <option value="">Todas as prioridades</option>
          {(Object.keys(PRIORITY_CONFIG) as Priority[]).map((p) => (
            <option key={p} value={p}>
              {PRIORITY_CONFIG[p].label}
            </option>
          ))}
        </select>

        <select
          value={contextTypeFilter}
          onChange={(e) =>
            setContextTypeFilter(e.target.value as TaskContextType | "")
          }
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        >
          <option value="">Todos os contextos</option>
          {(Object.keys(CONTEXT_CONFIG) as TaskContextType[]).map((c) => (
            <option key={c} value={c}>
              {CONTEXT_CONFIG[c].label}
            </option>
          ))}
        </select>

        {/* <button
          type="button"
          onClick={() => router.push("/admin/tasks/new")}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" /> Nova tarefa
        </button> */}

        {/* Toggle vista */}
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setView("table")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${view === "table" ? "bg-slate-100 text-slate-800" : "text-slate-500 hover:text-slate-700"}`}
          >
            <List className="h-3.5 w-3.5" /> Tabela
          </button>
          <button
            type="button"
            onClick={() => setView("kanban")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${view === "kanban" ? "bg-slate-100 text-slate-800" : "text-slate-500 hover:text-slate-700"}`}
          >
            <Kanban className="h-3.5 w-3.5" /> Kanban
          </button>
        </div>
      </div>

      {/* Kanban */}
      {view === "kanban" && !loading && !error && (
        <KanbanBoard
          tasks={visible}
          onMove={async (taskId, newStatus) => {
            await updateTaskStatus(taskId, newStatus);
            fetchTasks();
          }}
          onSelect={setSelectedId}
          onEdit={(id) => router.push(`/admin/tasks/${id}/edit`)}
        />
      )}

      {/* Table */}
      {view === "table" && (
        <>
          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="w-12" />
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Título
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 w-28">
                    Contexto
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 w-28">
                    Estado
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 w-28">
                    Prioridade
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 w-36">
                    Responsável
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 w-28">
                    Prazo
                  </th>
                  <th className="w-20" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-5 py-16 text-center text-sm text-slate-400"
                    >
                      A carregar…
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-5 py-16 text-center text-sm text-red-500"
                    >
                      {error}
                    </td>
                  </tr>
                ) : visible.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-5 py-16 text-center text-sm text-slate-400"
                    >
                      Nenhuma tarefa encontrada.
                    </td>
                  </tr>
                ) : (
                  visible.map((task) => {
                    const overdue = isOverdue(task);
                    const ctxCfg = CONTEXT_CONFIG[task.contextType];
                    const statusCfg = STATUS_CONFIG[task.status];
                    const priCfg = PRIORITY_CONFIG[task.priority];
                    const toggling = togglingTasks.has(task.id);
                    return (
                      <tr
                        key={task.id}
                        className="hover:bg-slate-50/60 transition-colors group"
                      >
                        <td className="pl-4 pr-1 py-3.5">
                          <button
                            type="button"
                            onClick={() => handleToggleDone(task)}
                            disabled={toggling}
                            title={
                              task.status === "DONE"
                                ? "Reabrir tarefa"
                                : "Marcar como concluída"
                            }
                            className={`flex h-5 w-5 items-center justify-center rounded border-2 transition-all disabled:opacity-40 ${
                              task.status === "DONE"
                                ? "border-emerald-500 bg-emerald-500 text-white"
                                : "border-slate-300 bg-white text-transparent hover:border-emerald-400 hover:text-emerald-300"
                            }`}
                          >
                            <Check className="h-3 w-3" strokeWidth={3} />
                          </button>
                        </td>
                        <td
                          className="px-5 py-3.5 cursor-pointer"
                          onClick={() => setSelectedId(task.id)}
                        >
                          <span
                            className={`font-medium ${task.status === "DONE" ? "line-through text-slate-400" : "text-slate-900"}`}
                          >
                            {task.title}
                          </span>
                          {task.requiresPhotoProof && (
                            <span title="Prova fotográfica sugerida">
                              <Camera className="inline ml-2 h-3.5 w-3.5 text-amber-400" />
                            </span>
                          )}
                        </td>
                        <td
                          className="px-5 py-3.5"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`${ctxCfg.path}/${task.contextId}`);
                          }}
                        >
                          <span
                            className={`inline-flex cursor-pointer whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium transition-opacity hover:opacity-75 ${ctxCfg.color}`}
                          >
                            {ctxCfg.label}
                          </span>
                        </td>
                        <td
                          className="px-5 py-3.5 cursor-pointer"
                          onClick={() => setSelectedId(task.id)}
                        >
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${statusCfg.color}`}
                          >
                            {statusCfg.label}
                          </span>
                        </td>
                        <td
                          className="px-5 py-3.5 cursor-pointer"
                          onClick={() => setSelectedId(task.id)}
                        >
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${priCfg.color}`}
                          >
                            {priCfg.label}
                          </span>
                        </td>
                        <td
                          className="px-5 py-3.5 text-slate-600 cursor-pointer"
                          onClick={() => setSelectedId(task.id)}
                        >
                          {task.assignee?.name ?? (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td
                          className={`px-5 py-3.5 text-sm cursor-pointer ${overdue ? "text-red-500 font-medium" : "text-slate-500"}`}
                          onClick={() => setSelectedId(task.id)}
                        >
                          {task.dueDate ? (
                            new Date(task.dueDate).toLocaleDateString("pt-MZ", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="px-2 py-3.5">
                          <div className="flex items-center justify-end gap-0.5">
                            {task.status !== "DONE" && (
                              <button
                                type="button"
                                onClick={() => handleCancelTask(task)}
                                disabled={toggling}
                                title={
                                  task.status === "CANCELLED"
                                    ? "Reabrir tarefa"
                                    : "Cancelar tarefa"
                                }
                                className={`flex h-6 w-6 items-center justify-center rounded transition-colors disabled:opacity-40 ${
                                  task.status === "CANCELLED"
                                    ? "text-red-500 bg-red-50"
                                    : "text-slate-300 hover:bg-red-50 hover:text-red-500"
                                }`}
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                router.push(`/admin/tasks/${task.id}/edit`)
                              }
                              className="flex h-6 w-6 items-center justify-center rounded text-slate-300 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                              title="Editar"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(task.id)}
                              className="flex h-6 w-6 items-center justify-center rounded text-slate-300 hover:bg-red-50 hover:text-red-500 transition-colors"
                              title="Eliminar"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {total > 50 && (
            <p className="text-center text-sm text-slate-400">
              A mostrar 50 de {total} tarefas. Refine os filtros para ver mais.
            </p>
          )}
        </>
      )}

      {/* Detail modal */}
      {selectedId && (
        <TaskDetailModal
          taskId={selectedId}
          onClose={() => setSelectedId(null)}
          onEdited={() => {
            setSelectedId(null);
            fetchTasks();
          }}
          onDeleted={() => {
            setSelectedId(null);
            fetchTasks();
          }}
          onEdit={(id) => router.push(`/admin/tasks/${id}/edit`)}
          onNavigate={(path) => router.push(path)}
        />
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Eliminar tarefa"
        message="Esta acção é irreversível. Tem a certeza que pretende eliminar esta tarefa?"
        confirmLabel="Eliminar"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// ── Kanban Board ─────────────────────────────────────────────────────────────

const KANBAN_COLS: {
  status: TaskStatus;
  label: string;
  color: string;
  bg: string;
}[] = [
  {
    status: "TODO",
    label: "Por fazer",
    color: "text-slate-600",
    bg: "bg-slate-50",
  },
  {
    status: "IN_PROGRESS",
    label: "Em progresso",
    color: "text-blue-700",
    bg: "bg-blue-50/60",
  },
  {
    status: "DONE",
    label: "Concluída",
    color: "text-emerald-700",
    bg: "bg-emerald-50/60",
  },
];

function KanbanBoard({
  tasks,
  onMove,
  onSelect,
  onEdit,
}: {
  tasks: Task[];
  onMove: (taskId: string, status: TaskStatus) => Promise<void>;
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
}) {
  const [dragging, setDragging] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);
  const [moving, setMoving] = useState<string | null>(null);

  function byStatus(s: TaskStatus) {
    return tasks.filter((t) => t.status === s);
  }

  async function handleDrop(status: TaskStatus) {
    if (!dragging || moving) return;
    const task = tasks.find((t) => t.id === dragging);
    if (!task || task.status === status) {
      setDragging(null);
      setDragOver(null);
      return;
    }
    setMoving(dragging);
    setDragging(null);
    setDragOver(null);
    try {
      await onMove(dragging, status);
    } finally {
      setMoving(null);
    }
  }

  return (
    <div className="grid grid-cols-3 gap-4">
      {KANBAN_COLS.map((col) => {
        const colTasks = byStatus(col.status);
        const isOver = dragOver === col.status;
        return (
          <div
            key={col.status}
            className={`rounded-2xl border-2 transition-colors ${isOver ? "border-primary/40 bg-primary/5" : "border-slate-200/80 " + col.bg}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(col.status);
            }}
            onDragLeave={() => setDragOver(null)}
            onDrop={() => handleDrop(col.status)}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/60">
              <span
                className={`text-xs font-semibold uppercase tracking-wide ${col.color}`}
              >
                {col.label}
              </span>
              <span className="text-xs font-medium text-slate-400">
                {colTasks.length}
              </span>
            </div>
            <div className="p-3 space-y-2 min-h-32">
              {colTasks.map((task) => {
                const overdue =
                  !!task.dueDate &&
                  task.status !== "DONE" &&
                  new Date(task.dueDate) < new Date();
                const priCfg = PRIORITY_CONFIG[task.priority];
                const isDragging = dragging === task.id;
                const isMoving = moving === task.id;
                return (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={() => setDragging(task.id)}
                    onDragEnd={() => {
                      setDragging(null);
                      setDragOver(null);
                    }}
                    className={`rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm cursor-grab active:cursor-grabbing select-none transition-opacity ${isDragging || isMoving ? "opacity-40" : "hover:shadow-md"}`}
                  >
                    <p
                      className={`text-sm font-medium leading-snug mb-2 cursor-pointer hover:text-primary transition-colors ${task.status === "DONE" ? "line-through text-slate-400" : "text-slate-800"}`}
                      onClick={() => onSelect(task.id)}
                    >
                      {task.title}
                    </p>
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${priCfg.color}`}
                      >
                        {priCfg.label}
                      </span>
                      <div className="flex items-center gap-1">
                        {task.dueDate && (
                          <span
                            className={`text-xs ${overdue ? "font-medium text-red-600" : "text-slate-400"}`}
                          >
                            {new Date(task.dueDate).toLocaleDateString(
                              "pt-MZ",
                              { day: "2-digit", month: "short" },
                            )}
                            {overdue && " ⚠"}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit(task.id);
                          }}
                          className="flex h-5 w-5 items-center justify-center rounded text-slate-300 hover:text-slate-600 transition-colors"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    {task.assignee && (
                      <p className="text-xs text-slate-400 mt-1.5 truncate">
                        {task.assignee.name}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Task Detail Modal ────────────────────────────────────────────────────────

function TaskDetailModal({
  taskId,
  onClose,
  onEdited,
  onDeleted,
  onEdit,
  onNavigate,
}: {
  taskId: string;
  onClose: () => void;
  onEdited: () => void;
  onDeleted: () => void;
  onEdit: (id: string) => void;
  onNavigate: (path: string) => void;
}) {
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [advancing, setAdvancing] = useState(false);
  const [advError, setAdvError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [photoUrl, setPhotoUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    getTask(taskId)
      .then(setTask)
      .finally(() => setLoading(false));
  }, [taskId]);

  async function advanceStatus() {
    if (!task || advancing) return;
    setAdvancing(true);
    setAdvError(null);
    try {
      const updated = await updateTaskStatus(task.id, NEXT_STATUS[task.status]);
      setTask(updated);
      onEdited();
    } catch (e: unknown) {
      setAdvError(
        e instanceof Error ? e.message : "Erro ao actualizar estado.",
      );
    } finally {
      setAdvancing(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteTask(taskId);
      onDeleted();
    } finally {
      setDeleting(false);
    }
  }

  async function handleAddPhoto(e: React.FormEvent) {
    e.preventDefault();
    if (!task || !photoUrl.trim()) return;
    setSubmitting(true);
    setPhotoError(null);
    try {
      const proof = await addPhotoProof(task.id, photoUrl.trim());
      setTask((prev) =>
        prev
          ? { ...prev, photoProofs: [...(prev.photoProofs ?? []), proof] }
          : prev,
      );
      setPhotoUrl("");
    } catch (e: unknown) {
      setPhotoError(
        e instanceof Error ? e.message : "Erro ao anexar fotografia.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const ctxCfg = task ? CONTEXT_CONFIG[task.contextType] : null;
  const statusCfg = task ? STATUS_CONFIG[task.status] : null;
  const priCfg = task ? PRIORITY_CONFIG[task.priority] : null;
  const overdue = task
    ? !!task.dueDate &&
      task.status !== "DONE" &&
      new Date(task.dueDate) < new Date()
    : false;

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        onClick={onClose}
      >
        <div
          className="w-full max-w-lg rounded-2xl bg-white shadow-xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-4">
            <div className="flex-1 min-w-0">
              {loading ? (
                <div className="h-5 w-48 rounded bg-slate-100 animate-pulse" />
              ) : (
                <h2
                  className={`text-base font-semibold leading-snug ${task?.status === "DONE" ? "line-through text-slate-400" : "text-slate-900"}`}
                >
                  {task?.title}
                </h2>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <div className="px-6 py-5 space-y-5">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-4 rounded bg-slate-100 animate-pulse"
                    style={{ width: `${60 + i * 10}%` }}
                  />
                ))}
              </div>
            ) : task ? (
              <>
                {/* Description */}
                {task.description && (
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {task.description}
                  </p>
                )}

                {/* Photo proof section */}
                {task.requiresPhotoProof && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 space-y-3">
                    <div className="flex items-center gap-2">
                      <Camera className="h-4 w-4 text-amber-500 shrink-0" />
                      <p className="text-sm font-medium text-amber-700">
                        Prova fotográfica (opcional) —{" "}
                        {task.photoProofs?.length ?? 0} foto(s) anexada(s)
                      </p>
                    </div>

                    {/* Existing proofs */}
                    {(task.photoProofs?.length ?? 0) > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {task.photoProofs!.map((p) => (
                          <a
                            key={p.id}
                            href={p.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1 rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-xs text-amber-700 hover:bg-amber-100 transition-colors"
                          >
                            <LinkIcon className="h-3 w-3" />
                            {p.uploadedBy.name}
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Add photo URL */}
                    <form onSubmit={handleAddPhoto} className="flex gap-2">
                      <input
                        type="url"
                        value={photoUrl}
                        onChange={(e) => setPhotoUrl(e.target.value)}
                        placeholder="URL da fotografia…"
                        className="flex-1 h-8 rounded-lg border border-amber-200 bg-white px-2.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300"
                        required
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="h-8 px-3 rounded-lg bg-amber-500 text-xs font-medium text-white hover:bg-amber-600 disabled:opacity-50 transition-colors"
                      >
                        {submitting ? "…" : "Anexar"}
                      </button>
                    </form>

                    {photoError && (
                      <p className="text-xs text-red-600">{photoError}</p>
                    )}
                  </div>
                )}

                {/* Metadata grid */}
                <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                  <MetaRow label="Estado">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusCfg!.color}`}
                    >
                      {statusCfg!.label}
                    </span>
                  </MetaRow>
                  <MetaRow label="Prioridade">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${priCfg!.color}`}
                    >
                      {priCfg!.label}
                    </span>
                  </MetaRow>
                  <MetaRow label="Contexto">
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(`${ctxCfg!.path}/${task.contextId}`)
                      }
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium hover:opacity-75 transition-opacity ${ctxCfg!.color}`}
                    >
                      {ctxCfg!.label} <ExternalLink className="h-3 w-3" />
                    </button>
                  </MetaRow>
                  <MetaRow label="Responsável">
                    <span className="text-sm text-slate-700">
                      {task.assignee?.name ?? "—"}
                    </span>
                  </MetaRow>
                  <MetaRow label="Data limite">
                    {task.dueDate ? (
                      <span
                        className={`text-sm ${overdue ? "font-medium text-red-600" : "text-slate-700"}`}
                      >
                        {new Date(task.dueDate).toLocaleDateString("pt-MZ", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                        {overdue && " ⚠"}
                      </span>
                    ) : (
                      <span className="text-sm text-slate-400">—</span>
                    )}
                  </MetaRow>
                  <MetaRow label="Criada em">
                    <span className="text-sm text-slate-700">
                      {new Date(task.createdAt).toLocaleDateString("pt-MZ", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </MetaRow>
                </div>

                {/* Advance error */}
                {advError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {advError}
                  </div>
                )}
              </>
            ) : null}
          </div>

          {/* Footer */}
          {!loading && task && (
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setConfirmDel(true)}
                className="text-sm text-slate-400 hover:text-red-500 transition-colors"
              >
                Eliminar
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(task.id)}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <Pencil className="h-4 w-4" /> Editar
                </button>
                <button
                  type="button"
                  onClick={advanceStatus}
                  disabled={advancing}
                  className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-40 transition-colors"
                >
                  <Check className="h-4 w-4" />
                  {advancing ? "A actualizar…" : NEXT_LABEL[task.status]}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={confirmDel}
        title="Eliminar tarefa"
        message="Esta acção é irreversível. Tem a certeza que pretende eliminar esta tarefa?"
        confirmLabel="Eliminar"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDel(false)}
      />
    </>
  );
}

function MetaRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
        {label}
      </p>
      {children}
    </div>
  );
}
