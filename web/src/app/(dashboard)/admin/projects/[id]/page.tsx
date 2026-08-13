"use client";

import {
  AlertTriangle,
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ExternalLink,
  FileText,
  Paperclip,
  Pencil,
  Plus,
  Trash2,
  Upload,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertModal } from "@/components/ui/alert-modal";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { UserSearchCombobox } from "@/components/ui/user-search-combobox";
import {
  createFinancialEntry,
  deleteFinancialEntry,
  type FinancialEntry,
  type FinancialEntryStatus,
  type FinancialSummary,
  getFinancialSummary,
  getMissingRequiredDocuments,
  listFinancialEntries,
} from "@/lib/financial-api";
import {
  type ClientPayment,
  createClientPayment,
  deleteClientPayment,
  listClientPayments,
} from "@/lib/payments-api";
import {
  type AssignableUser,
  addProjectDocument,
  addTeamMember,
  addTeamToProject,
  getProject,
  LIFECYCLE_COLOR,
  LIFECYCLE_LABEL,
  listAssignableUsers,
  listProjectStaff,
  PROJECT_MANAGER_ROLE_LABEL,
  PROJECT_TEAM_ROLE_OPTIONS,
  type ProjectDetail,
  type ProjectDocument,
  type ProjectStaffEntry,
  removeProjectDocument,
  removeTeamMember,
  updateProjectStatus,
  updateTeamMemberRole,
} from "@/lib/projects-api";
import { getProposal } from "@/lib/proposals-api";
import { listTeams } from "@/lib/staff-api";
import {
  addPhotoProof,
  type BulkTaskItem,
  createTask,
  createTasksBulk,
  deleteTask,
  getTask,
  listTasks,
  type Task,
  type TaskStatus,
  tasksPdfUrl,
  updateTaskStatus,
} from "@/lib/tasks-api";
import type { ProposalDetail, TeamListItem } from "@/lib/types";

// ── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso)
    .toLocaleDateString("pt-MZ", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(".", "");
}

function fmtMzn(val: number | string | null | undefined) {
  if (val === null || val === undefined) return "—";
  return new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    minimumFractionDigits: 0,
  }).format(Number(val));
}

// ── Financeiro: linhas inline (Nova entrada / Registar pagamento) ───────────

interface EntryRow {
  supplierName: string;
  description: string;
  invoiceNumber: string;
  expectedAmountMzn: string;
  paidAmountMzn: string;
  extraExpensesMzn: string;
  status: FinancialEntryStatus;
  notes: string;
}
function emptyEntryRow(): EntryRow {
  return {
    supplierName: "",
    description: "",
    invoiceNumber: "",
    expectedAmountMzn: "",
    paidAmountMzn: "",
    extraExpensesMzn: "",
    status: "PENDENTE",
    notes: "",
  };
}

interface PayRow {
  amountMzn: string;
  paidAt: string;
  reference: string;
  notes: string;
  receiptFile: File | null;
}
function emptyPayRow(): PayRow {
  return {
    amountMzn: "",
    paidAt: new Date().toISOString().slice(0, 10),
    reference: "",
    notes: "",
    receiptFile: null,
  };
}

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  DIRECTOR: "Director",
  SALES_MANAGER: "Gestor de Vendas",
  FINANCE_MANAGER: "Gestor Financeiro",
  OPS_MANAGER: "Gestor de Operações",
  PROJECT_MANAGER: "Gestor de Projecto",
  HR_MANAGER: "Gestão de RH",
  AUDITOR: "Auditor",
};

function StatusField({
  label,
  hint,
  value,
  options,
  colors,
  busy,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  options: Record<string, string>;
  colors: Record<string, string>;
  busy: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-slate-600">{label}</p>
        <p className="text-[11px] text-slate-400">{hint}</p>
      </div>
      <div className="relative">
        <select
          value={value}
          disabled={busy}
          onChange={(e) => onChange(e.target.value)}
          className={`appearance-none rounded-full pl-2.5 pr-6 py-1 text-xs font-medium border-0 cursor-pointer disabled:opacity-60 disabled:cursor-wait focus:outline-none focus:ring-2 focus:ring-primary/30 ${colors[value] ?? "bg-slate-100 text-slate-600"}`}
        >
          {Object.entries(options).map(([key, optLabel]) => (
            <option key={key} value={key}>
              {optLabel}
            </option>
          ))}
        </select>
        <Pencil className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 h-2.5 w-2.5 opacity-50" />
      </div>
    </div>
  );
}

// ── Task helpers ──────────────────────────────────────────────────────────────

const TASK_STATUS_CONFIG: Record<TaskStatus, { label: string; color: string }> =
  {
    TODO: { label: "Por fazer", color: "bg-slate-100 text-slate-600" },
    IN_PROGRESS: { label: "Em progresso", color: "bg-blue-50 text-blue-600" },
    DONE: { label: "Concluída", color: "bg-emerald-50 text-emerald-600" },
    CANCELLED: { label: "Cancelada", color: "bg-red-50 text-red-500" },
  };

const PRIORITY_CONFIG: Record<string, { label: string; color: string }> = {
  LOW: { label: "Baixa", color: "bg-green-50 text-green-600" },
  MEDIUM: { label: "Média", color: "bg-yellow-50 text-yellow-700" },
  HIGH: { label: "Alta", color: "bg-orange-50 text-orange-600" },
  URGENT: { label: "Urgente", color: "bg-red-50 text-red-600" },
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

// ── Tab types ─────────────────────────────────────────────────────────────────

type Tab =
  | "overview"
  | "materials"
  | "team"
  | "tasks"
  | "documents"
  | "payments";

// ── Task Detail Modal ─────────────────────────────────────────────────────────

function TaskDetailModal({
  taskId,
  onClose,
  onUpdated,
  onDeleted,
}: {
  taskId: string;
  onClose: () => void;
  onUpdated: (task: Task) => void;
  onDeleted: (id: string) => void;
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
  const [alertMsg, setAlertMsg] = useState<string | null>(null);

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
      onUpdated(updated);
    } catch (e) {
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
      onDeleted(taskId);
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
    } catch (e) {
      setPhotoError(
        e instanceof Error ? e.message : "Erro ao anexar fotografia.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const statusCfg = task ? TASK_STATUS_CONFIG[task.status] : null;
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
          <div className="px-6 py-5 space-y-5 max-h-[60vh] overflow-y-auto">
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
                {task.description && (
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {task.description}
                  </p>
                )}

                {/* Photo proof */}
                {task.requiresPhotoProof && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 space-y-3">
                    <div className="flex items-center gap-2">
                      <Camera className="h-4 w-4 text-amber-500 shrink-0" />
                      <p className="text-sm font-medium text-amber-700">
                        Prova fotográfica (opcional) —{" "}
                        {task.photoProofs?.length ?? 0} foto(s) anexada(s)
                      </p>
                    </div>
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
                            <ExternalLink className="h-3 w-3" />{" "}
                            {p.uploadedBy.name}
                          </a>
                        ))}
                      </div>
                    )}
                    <form onSubmit={handleAddPhoto} className="flex gap-2">
                      <input
                        type="url"
                        value={photoUrl}
                        onChange={(e) => setPhotoUrl(e.target.value)}
                        placeholder="URL da fotografia…"
                        className="flex-1 h-8 rounded-lg border border-amber-200 bg-white px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-300"
                        required
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="h-8 px-3 rounded-lg bg-amber-500 text-xs font-medium text-white hover:bg-amber-600 disabled:opacity-50"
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
                  <div>
                    <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
                      Estado
                    </p>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusCfg!.color}`}
                    >
                      {statusCfg!.label}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
                      Prioridade
                    </p>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${priCfg!.color}`}
                    >
                      {priCfg!.label}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
                      Responsável
                    </p>
                    <span className="text-sm text-slate-700">
                      {task.assignee?.name ?? "—"}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
                      Data limite
                    </p>
                    {task.dueDate ? (
                      <span
                        className={`text-sm ${overdue ? "font-medium text-red-600" : "text-slate-700"}`}
                      >
                        {fmtDate(task.dueDate)}
                        {overdue && " ⚠"}
                      </span>
                    ) : (
                      <span className="text-sm text-slate-400">—</span>
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
                      Criada em
                    </p>
                    <span className="text-sm text-slate-700">
                      {fmtDate(task.createdAt)}
                    </span>
                  </div>
                </div>

                {advError && <p className="text-xs text-red-500">{advError}</p>}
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
          )}
        </div>
      </div>

      <AlertModal
        open={!!alertMsg}
        message={alertMsg ?? ""}
        onClose={() => setAlertMsg(null)}
      />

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

// ── Main component ────────────────────────────────────────────────────────────

export default function ProjectDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("overview");

  // Proposal lines
  const [proposalDetail, setProposalDetail] = useState<ProposalDetail | null>(
    null,
  );
  const [proposalLoading, setProposalLoading] = useState(false);

  // Team
  const [assignable, setAssignable] = useState<AssignableUser[]>([]);
  const [addingMember, setAddingMember] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [memberSearch, setMemberSearch] = useState("");
  const [showMemberDrop, setShowMemberDrop] = useState(false);
  const memberRef = useRef<HTMLDivElement>(null);
  const [teamBusy, setTeamBusy] = useState(false);
  const [removeMemberConfirm, setRemoveMemberConfirm] = useState<string | null>(
    null,
  );

  function reloadProject() {
    getProject(id)
      .then((p) => setProject(p))
      .catch(() => {});
  }

  const [statusBusy, setStatusBusy] = useState(false);

  async function handleStatusChange(value: ProjectDetail["lifecycleStatus"]) {
    setStatusBusy(true);
    try {
      const updated = await updateProjectStatus(id, value);
      setProject((p) => (p ? { ...p, ...updated } : p));
    } catch {
      // erro visível pelo estado não ter mudado; mantém o valor anterior
    } finally {
      setStatusBusy(false);
    }
  }

  // Payments
  const [payments, setPayments] = useState<ClientPayment[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [showPayRows, setShowPayRows] = useState(false);
  const [payRows, setPayRows] = useState<PayRow[]>([emptyPayRow()]);
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  // Financeiro
  const [financialEntries, setFinancialEntries] = useState<FinancialEntry[]>(
    [],
  );
  const [financialSummary, setFinancialSummary] =
    useState<FinancialSummary | null>(null);
  const [missingDocs, setMissingDocs] = useState<
    { id: string; label: string }[]
  >([]);
  const [financialLoading, setFinancialLoading] = useState(false);
  const [showEntryRows, setShowEntryRows] = useState(false);
  const [entryRows, setEntryRows] = useState<EntryRow[]>([emptyEntryRow()]);
  const [entryBusy, setEntryBusy] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);

  // Teams picker (for adding a whole team)
  const [showTeamPicker, setShowTeamPicker] = useState(false);
  const [teams, setTeams] = useState<TeamListItem[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [teamPickerBusy, setTeamPickerBusy] = useState(false);

  // Staff allocations (added via "Adicionar equipa")
  const [staffAllocs, setStaffAllocs] = useState<ProjectStaffEntry[]>([]);
  const [staffAllocsLoaded, setStaffAllocsLoaded] = useState(false);

  // Alert modal
  const [alertMsg, setAlertMsg] = useState<string | null>(null);

  // Document category
  const [pendingDocCategory, setPendingDocCategory] = useState("Geral");

  // Tasks
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showBulkForm, setShowBulkForm] = useState(false);
  const [bulkRows, setBulkRows] = useState<BulkTaskItem[]>([
    { title: "", priority: "MEDIUM" },
  ]);
  const [taskBusy, setTaskBusy] = useState(false);
  const [taskError, setTaskError] = useState<string | null>(null);
  const [togglingTasks, setTogglingTasks] = useState<Set<string>>(new Set());

  // Documents
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [removeDocConfirm, setRemoveDocConfirm] = useState<string | null>(null);

  // Load project
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getProject(id)
      .then((p) => {
        if (!cancelled) setProject(p);
      })
      .catch((err) => {
        if (!cancelled)
          setError(
            err instanceof Error ? err.message : "Erro ao carregar projecto.",
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Proposal lines — lazy
  useEffect(() => {
    if (tab !== "materials" || !project?.proposal || proposalDetail) return;
    setProposalLoading(true);
    getProposal(project.proposal.id)
      .then(setProposalDetail)
      .catch(() => {})
      .finally(() => setProposalLoading(false));
  }, [tab, project, proposalDetail]);

  // Tasks — lazy
  useEffect(() => {
    if (tab !== "tasks") return;
    setTasksLoading(true);
    listTasks({ contextType: "PROJECT", contextId: id, limit: 100 })
      .then((res) => setTasks(res.data))
      .catch(() => {})
      .finally(() => setTasksLoading(false));
  }, [tab, id]);

  // Payments — lazy
  useEffect(() => {
    if (tab !== "payments") return;
    setPaymentsLoading(true);
    listClientPayments(id)
      .then(setPayments)
      .catch(() => {})
      .finally(() => setPaymentsLoading(false));
  }, [tab, id]);

  // Financeiro — lazy
  function reloadFinancial() {
    setFinancialLoading(true);
    Promise.all([
      listFinancialEntries(id),
      getFinancialSummary(id),
      getMissingRequiredDocuments(id),
    ])
      .then(([entries, summary, missing]) => {
        setFinancialEntries(entries);
        setFinancialSummary(summary);
        setMissingDocs(missing);
      })
      .catch(() => {})
      .finally(() => setFinancialLoading(false));
  }
  useEffect(() => {
    if (tab !== "payments") return;
    reloadFinancial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, id]);

  // Staff allocations — lazy, load once (needed both on the team tab and to
  // populate the "responsável" dropdown when adding tasks).
  useEffect(() => {
    if ((tab !== "team" && tab !== "tasks") || staffAllocsLoaded) return;
    listProjectStaff(id)
      .then((data) => {
        setStaffAllocs(data);
        setStaffAllocsLoaded(true);
      })
      .catch(() => {});
  }, [tab, id, staffAllocsLoaded]);

  // Assignable users — on demand
  useEffect(() => {
    if (!addingMember) return;
    listAssignableUsers(id)
      .then(setAssignable)
      .catch(() => setAssignable([]));
  }, [addingMember, id]);

  // Close member dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (memberRef.current && !memberRef.current.contains(e.target as Node))
        setShowMemberDrop(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  async function handleAddMember() {
    if (!selectedUserId) return;
    setTeamBusy(true);
    try {
      const member = await addTeamMember(id, selectedUserId);
      setProject((p) => (p ? { ...p, team: [...p.team, member] } : p));
      setAddingMember(false);
      setSelectedUserId("");
      setMemberSearch("");
      setAssignable([]);
    } catch (err) {
      setAlertMsg(
        err instanceof Error ? err.message : "Erro ao adicionar membro.",
      );
    } finally {
      setTeamBusy(false);
    }
  }

  async function handleRemoveMember(userId: string) {
    setTeamBusy(true);
    try {
      await removeTeamMember(id, userId);
      setProject((p) =>
        p ? { ...p, team: p.team.filter((m) => m.userId !== userId) } : p,
      );
    } catch (err) {
      setAlertMsg(
        err instanceof Error ? err.message : "Erro ao remover membro.",
      );
    } finally {
      setTeamBusy(false);
      setRemoveMemberConfirm(null);
    }
  }

  async function handleChangeTeamRole(
    userId: string,
    roleOnProject: string | null,
  ) {
    try {
      const updated = await updateTeamMemberRole(id, userId, roleOnProject);
      setProject((p) => {
        if (!p) return p;
        const nextTeam = p.team.map((m) => (m.userId === userId ? updated : m));
        // Espelha imediatamente na Visão Geral quando alguém é definido como Gestor de Projecto.
        const nextSupervisor =
          roleOnProject === PROJECT_MANAGER_ROLE_LABEL
            ? {
                id: updated.user.id,
                name: updated.user.name,
                email: updated.user.email,
              }
            : p.supervisor;
        return { ...p, team: nextTeam, supervisor: nextSupervisor };
      });
    } catch (err) {
      setAlertMsg(
        err instanceof Error
          ? err.message
          : "Erro ao actualizar o papel no projecto.",
      );
    }
  }

  // ── Financeiro: entradas (fornecedores) ──────────────────────────────────
  function addEntryRow() {
    setEntryRows((prev) => [...prev, emptyEntryRow()]);
  }
  function removeEntryRow(i: number) {
    setEntryRows((prev) => prev.filter((_, idx) => idx !== i));
  }
  function setEntryField<K extends keyof EntryRow>(
    i: number,
    field: K,
    value: EntryRow[K],
  ) {
    setEntryRows((prev) =>
      prev.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)),
    );
  }
  async function handleSaveEntryRows() {
    const valid = entryRows.filter(
      (r) => r.supplierName.trim() && r.expectedAmountMzn,
    );
    if (valid.length === 0) {
      setEntryError(
        "Preencha pelo menos uma linha com fornecedor e valor previsto.",
      );
      return;
    }
    setEntryBusy(true);
    setEntryError(null);
    try {
      await Promise.all(
        valid.map((r) =>
          createFinancialEntry(id, {
            supplierName: r.supplierName.trim(),
            description: r.description || undefined,
            invoiceNumber: r.invoiceNumber || undefined,
            expectedAmountMzn: Number(r.expectedAmountMzn),
            paidAmountMzn: r.paidAmountMzn
              ? Number(r.paidAmountMzn)
              : undefined,
            extraExpensesMzn: r.extraExpensesMzn
              ? Number(r.extraExpensesMzn)
              : undefined,
            status: r.status,
            notes: r.notes || undefined,
          }),
        ),
      );
      setShowEntryRows(false);
      setEntryRows([emptyEntryRow()]);
      reloadFinancial();
    } catch (e: unknown) {
      setEntryError(
        e instanceof Error ? e.message : "Erro ao criar entradas financeiras.",
      );
    } finally {
      setEntryBusy(false);
    }
  }

  // ── Financeiro: pagamentos do cliente ─────────────────────────────────────
  function addPayRow() {
    setPayRows((prev) => [...prev, emptyPayRow()]);
  }
  function removePayRow(i: number) {
    setPayRows((prev) => prev.filter((_, idx) => idx !== i));
  }
  function setPayField<K extends keyof PayRow>(
    i: number,
    field: K,
    value: PayRow[K],
  ) {
    setPayRows((prev) =>
      prev.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)),
    );
  }
  async function handleSavePayRows() {
    const valid = payRows.filter((r) => r.amountMzn && r.paidAt);
    if (valid.length === 0) {
      setPayError("Preencha pelo menos uma linha com valor e data.");
      return;
    }
    setPayBusy(true);
    setPayError(null);
    try {
      const created = await Promise.all(
        valid.map((r) =>
          createClientPayment(
            id,
            {
              amountMzn: Number(r.amountMzn),
              paidAt: r.paidAt,
              reference: r.reference || undefined,
              notes: r.notes || undefined,
            },
            r.receiptFile ?? undefined,
          ),
        ),
      );
      setPayments((prev) => [...created, ...prev]);
      setShowPayRows(false);
      setPayRows([emptyPayRow()]);
      reloadProject();
    } catch (e: unknown) {
      setPayError(
        e instanceof Error ? e.message : "Erro ao registar pagamentos.",
      );
    } finally {
      setPayBusy(false);
    }
  }

  function addBulkRow() {
    setBulkRows((prev) => [...prev, { title: "", priority: "MEDIUM" }]);
  }

  function removeBulkRow(i: number) {
    setBulkRows((prev) => prev.filter((_, idx) => idx !== i));
  }

  function setBulkField<K extends keyof BulkTaskItem>(
    i: number,
    field: K,
    value: BulkTaskItem[K],
  ) {
    setBulkRows((prev) =>
      prev.map((row, idx) => (idx === i ? { ...row, [field]: value } : row)),
    );
  }

  async function handleToggleDone(task: Task) {
    if (togglingTasks.has(task.id)) return;
    setTogglingTasks((prev) => new Set(prev).add(task.id));
    try {
      const nextStatus = task.status === "DONE" ? "TODO" : "DONE";
      const updated = await updateTaskStatus(task.id, nextStatus);
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch {
      // silently fail — state unchanged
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
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch {
      // silently fail — state unchanged
    } finally {
      setTogglingTasks((prev) => {
        const s = new Set(prev);
        s.delete(task.id);
        return s;
      });
    }
  }

  async function handleSaveBulk() {
    const valid = bulkRows.filter((r) => r.title.trim());
    if (valid.length === 0) {
      setTaskError("Adicione pelo menos uma tarefa com título.");
      return;
    }
    setTaskBusy(true);
    setTaskError(null);
    try {
      const created = await createTasksBulk(
        id,
        valid.map((r) => ({
          ...r,
          title: r.title.trim(),
          assigneeId: r.assigneeId || undefined,
          dueDate: r.dueDate || undefined,
        })),
      );
      setTasks((prev) => [...prev, ...created]);
      setShowBulkForm(false);
      setBulkRows([{ title: "", priority: "MEDIUM" }]);
    } catch (err) {
      setTaskError(
        err instanceof Error ? err.message : "Erro ao criar tarefas.",
      );
    } finally {
      setTaskBusy(false);
    }
  }

  async function handleUploadDocument(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const doc = await addProjectDocument(id, file, pendingDocCategory);
      setProject((p) => (p ? { ...p, documents: [doc, ...p.documents] } : p));
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Erro ao carregar documento.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleAddTeam() {
    if (!selectedTeamId) return;
    setTeamPickerBusy(true);
    try {
      const result = await addTeamToProject(id, selectedTeamId);
      // Refresh staff allocations
      listProjectStaff(id)
        .then(setStaffAllocs)
        .catch(() => {});
      setShowTeamPicker(false);
      setSelectedTeamId("");
      if (result.added === 0) {
        setAlertMsg(
          `Todos os membros de "${result.teamName}" já estão na equipa do projecto.`,
        );
      }
    } catch (err) {
      setAlertMsg(
        err instanceof Error ? err.message : "Erro ao adicionar equipa.",
      );
    } finally {
      setTeamPickerBusy(false);
    }
  }

  async function handleRemoveDocument(documentId: string) {
    try {
      await removeProjectDocument(id, documentId);
      setProject((p) =>
        p
          ? { ...p, documents: p.documents.filter((d) => d.id !== documentId) }
          : p,
      );
    } catch (err) {
      setAlertMsg(
        err instanceof Error ? err.message : "Erro ao remover documento.",
      );
    } finally {
      setRemoveDocConfirm(null);
    }
  }

  // Responsáveis atribuíveis a tarefas: membros da equipa (ProjectTeam) +
  // colaboradores alocados via "Adicionar equipa" que tenham login (User) associado.
  const assignableTaskUsers = (() => {
    const byId = new Map<string, { id: string; name: string }>();
    (project?.team ?? []).forEach((m) =>
      byId.set(m.userId, { id: m.userId, name: m.user.name }),
    );
    staffAllocs.forEach((a) => {
      if (a.staff.user)
        byId.set(a.staff.user.id, {
          id: a.staff.user.id,
          name: a.staff.user.name,
        });
    });
    return Array.from(byId.values());
  })();

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading)
    return (
      <div className="py-32 text-center text-sm text-slate-400">
        A carregar projecto…
      </div>
    );

  if (error || !project) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-slate-400">
        <p className="text-sm text-red-500">
          {error ?? "Projecto não encontrado."}
        </p>
        <button
          type="button"
          onClick={() => router.push("/admin/projects")}
          className="mt-4 text-sm text-primary hover:underline"
        >
          Voltar à lista
        </button>
      </div>
    );
  }

  const tabs: { key: Tab; label: string; badge?: number }[] = [
    { key: "overview", label: "Visão Geral" },
    { key: "materials", label: "Materiais & Equipamentos" },
    {
      key: "team",
      label: "Equipa",
      badge: project.team.length + staffAllocs.length || undefined,
    },
    { key: "tasks", label: "Tarefas" },
    {
      key: "documents",
      label: "Documentos",
      badge: project.documents.length || undefined,
    },
    {
      key: "payments",
      label: "Financeiro",
      badge: financialEntries.length || undefined,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Topo */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.push("/admin/projects")}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" /> Voltar à lista de projectos
        </button>
        {project.proposal && (
          <Link
            href={`/admin/proposals/${project.proposal.id}`}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-primary transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Ver proposta{" "}
            {project.proposal.code}
          </Link>
        )}
      </div>

      {/* Header */}
      <div className="flex items-start gap-3 flex-wrap">
        <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-md mt-1">
          {project.code}
        </span>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium mt-1 ${LIFECYCLE_COLOR[project.lifecycleStatus]}`}
          title="Estado visível tanto no admin como no Portal do Cliente"
        >
          {LIFECYCLE_LABEL[project.lifecycleStatus]}
        </span>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium mt-1 ${
            project.category === "EVENTO"
              ? "bg-blue-50 text-blue-600"
              : "bg-purple-50 text-purple-600"
          }`}
        >
          {project.category === "EVENTO" ? "Evento" : "Branding"}
        </span>
        <div className="w-full">
          <h1 className="text-2xl font-semibold text-slate-900 leading-tight">
            {project.name}
          </h1>
          {project.client && (
            <p className="text-base text-slate-500 mt-0.5">
              {project.client.name}
            </p>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.key
                ? "border-primary text-primary"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {t.label}
            {t.badge !== undefined && (
              <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium bg-slate-100 text-slate-500">
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Visão Geral ──────────────────────────────────────────────────────── */}
      {tab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4">
              <h2 className="text-sm font-semibold text-slate-700">
                Informações gerais
              </h2>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-400 mb-0.5">Cliente</p>
                  <p className="font-medium text-slate-900">
                    {project.client?.name ?? "—"}
                  </p>
                  {project.client?.company && (
                    <p className="text-xs text-slate-400">
                      {project.client.company}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-0.5">Supervisor</p>
                  <p className="font-medium text-slate-900">
                    {project.supervisor?.name ?? "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-0.5">Localização</p>
                  <p className="font-medium text-slate-900">
                    {project.location ?? "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-0.5">Progresso</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${project.progressPct}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-slate-600 w-8">
                      {project.progressPct}%
                    </span>
                  </div>
                </div>
              </div>
              {project.description && (
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-xs text-slate-400 mb-1">Descrição</p>
                  <div
                    className="rich-text text-sm text-slate-700"
                    dangerouslySetInnerHTML={{ __html: project.description }}
                  />
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4">
              <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-400" /> Fases e datas
              </h2>
              <div className="grid grid-cols-3 gap-4 text-sm">
                {[
                  {
                    label: "Montagem",
                    start: project.setupStartDate,
                    end: project.setupEndDate,
                  },
                  {
                    label: "Evento",
                    start: project.eventStartDate,
                    end: project.eventEndDate,
                  },
                  {
                    label: "Desmontagem",
                    start: project.teardownStartDate,
                    end: project.teardownEndDate,
                  },
                ].map(({ label, start, end }) => (
                  <div key={label}>
                    <p className="text-xs text-slate-400 mb-1">{label}</p>
                    <p className="text-slate-700">{fmtDate(start)}</p>
                    {end && end !== start && (
                      <p className="text-xs text-slate-400">
                        até {fmtDate(end)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-700">
                Estado do projecto
              </h2>
              <p className="text-xs text-slate-400 -mt-1">
                Visível tanto aqui como no Portal do Cliente.
              </p>
              <StatusField
                label="Estado"
                hint="Planeado → Confirmado → Em execução → Concluído"
                value={project.lifecycleStatus}
                options={LIFECYCLE_LABEL}
                colors={LIFECYCLE_COLOR}
                busy={statusBusy}
                onChange={(v) =>
                  handleStatusChange(v as ProjectDetail["lifecycleStatus"])
                }
              />
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-700">
                Financeiro
              </h2>
              <div className="space-y-2">
                {[
                  {
                    label: "Valor total",
                    val: project.totalValueMzn,
                    cls: "font-semibold text-slate-900",
                  },
                  {
                    label: "Pago",
                    val: project.paidAmountMzn,
                    cls: "text-emerald-600 font-medium",
                  },
                  {
                    label: "A receber",
                    val: project.receivableMzn,
                    cls: "text-amber-600 font-medium",
                  },
                  {
                    label: "Custo est.",
                    val: project.estimatedCostMzn,
                    cls: "text-slate-600",
                  },
                ].map(
                  ({ label, val, cls }) =>
                    val !== null &&
                    val !== undefined && (
                      <div
                        key={label}
                        className="flex items-center justify-between"
                      >
                        <span className="text-xs text-slate-400">{label}</span>
                        <span className={`text-sm ${cls}`}>{fmtMzn(val)}</span>
                      </div>
                    ),
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Materiais & Equipamentos ──────────────────────────────────────────── */}
      {tab === "materials" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
          {!project.proposal ? (
            <div className="py-16 text-center text-sm text-slate-400">
              Este projecto não tem proposta financeira associada.
            </div>
          ) : proposalLoading ? (
            <div className="py-16 text-center text-sm text-slate-400">
              A carregar itens…
            </div>
          ) : !proposalDetail?.financial?.lines?.length ? (
            <div className="py-16 text-center text-sm text-slate-400">
              Nenhum item na proposta financeira.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                    DESCRIÇÃO
                  </th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-400 w-20">
                    QTD
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 w-16">
                    UNID.
                  </th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-400 w-32">
                    PREÇO UNIT.
                  </th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-400 w-32">
                    TOTAL
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {proposalDetail.financial.lines.map((line, i) => (
                  <tr key={i} className="hover:bg-slate-50/40">
                    <td className="px-5 py-3.5 text-slate-800 font-medium">
                      {line.description}
                    </td>
                    <td className="px-5 py-3.5 text-right text-slate-600">
                      {Number(line.quantity)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">{line.unit}</td>
                    <td className="px-5 py-3.5 text-right text-slate-600">
                      {fmtMzn(Number(line.unitPriceMzn))}
                    </td>
                    <td className="px-5 py-3.5 text-right font-medium text-slate-800">
                      {fmtMzn(
                        Number(line.quantity) * Number(line.unitPriceMzn),
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50">
                  <td
                    colSpan={4}
                    className="px-5 py-3.5 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide"
                  >
                    Total
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold text-slate-900">
                    {fmtMzn(proposalDetail.financial.totalMzn)}
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      )}

      {/* ── Equipa ───────────────────────────────────────────────────────────── */}
      {tab === "team" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="text-sm text-slate-500">
              {project.team.length + staffAllocs.length} membro
              {project.team.length + staffAllocs.length !== 1 ? "s" : ""}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowTeamPicker(true);
                  setAddingMember(false);
                  listTeams()
                    .then(setTeams)
                    .catch(() => {});
                }}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 h-9 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Users className="h-4 w-4" /> Adicionar equipa
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingMember(true);
                  setShowTeamPicker(false);
                }}
                className="flex items-center gap-2 rounded-xl bg-primary px-4 h-9 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
              >
                <UserPlus className="h-4 w-4" /> Adicionar membro
              </button>
            </div>
          </div>

          {showTeamPicker && (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3">
              <p className="text-xs font-medium text-slate-600">
                Seleccionar equipa — todos os membros serão adicionados como
                staff do projecto
              </p>
              <div className="flex items-center gap-3">
                <select
                  value={selectedTeamId}
                  onChange={(e) => setSelectedTeamId(e.target.value)}
                  className="flex-1 h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">Escolher equipa…</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.members.length} membros)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddTeam}
                  disabled={!selectedTeamId || teamPickerBusy}
                  className="flex items-center gap-1.5 rounded-lg bg-primary px-3 h-9 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
                >
                  <Users className="h-3.5 w-3.5" />{" "}
                  {teamPickerBusy ? "A adicionar…" : "Adicionar"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowTeamPicker(false);
                    setSelectedTeamId("");
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {addingMember && (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex items-center gap-3">
              <div ref={memberRef} className="relative flex-1">
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => {
                    setMemberSearch(e.target.value);
                    setShowMemberDrop(true);
                    if (!e.target.value) setSelectedUserId("");
                  }}
                  onFocus={() => setShowMemberDrop(true)}
                  placeholder="Pesquisar utilizador…"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                {showMemberDrop && (
                  <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
                    {assignable
                      .filter(
                        (u) =>
                          !memberSearch ||
                          u.name
                            .toLowerCase()
                            .includes(memberSearch.toLowerCase()),
                      )
                      .slice(0, 8)
                      .map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onMouseDown={() => {
                            setSelectedUserId(u.id);
                            setMemberSearch(u.name);
                            setShowMemberDrop(false);
                          }}
                          className={`w-full px-3 py-2.5 text-left text-sm hover:bg-slate-50 transition-colors ${selectedUserId === u.id ? "bg-primary/5 text-primary font-medium" : "text-slate-700"}`}
                        >
                          {u.name}
                          <span className="ml-2 text-xs text-slate-400">
                            {ROLE_LABEL[u.role] ?? u.role}
                          </span>
                        </button>
                      ))}
                    {assignable.filter(
                      (u) =>
                        !memberSearch ||
                        u.name
                          .toLowerCase()
                          .includes(memberSearch.toLowerCase()),
                    ).length === 0 && (
                      <p className="px-3 py-3 text-sm text-slate-400">
                        Nenhum utilizador encontrado.
                      </p>
                    )}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={handleAddMember}
                disabled={!selectedUserId || teamBusy}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-3 h-9 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
              >
                <UserPlus className="h-3.5 w-3.5" /> Adicionar
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingMember(false);
                  setSelectedUserId("");
                  setMemberSearch("");
                }}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Membros da plataforma */}
          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Utilizadores da plataforma
              </span>
              <span className="ml-auto text-xs text-slate-400">
                {project.team.length}
              </span>
            </div>
            {project.team.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Nenhum utilizador adicionado.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      NOME
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      CARGO
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      PAPEL NO PROJECTO
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      EMAIL
                    </th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                      ACÇÕES
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {project.team.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/40">
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {m.user.name}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">
                        {ROLE_LABEL[m.user.role] ?? m.user.role}
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          value={m.roleOnProject ?? ""}
                          onChange={(e) =>
                            handleChangeTeamRole(
                              m.userId,
                              e.target.value || null,
                            )
                          }
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20"
                        >
                          <option value="">Sem papel definido</option>
                          {PROJECT_TEAM_ROLE_OPTIONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">
                        {m.user.email}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end">
                          <button
                            type="button"
                            title="Remover da equipa"
                            onClick={() => setRemoveMemberConfirm(m.userId)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                          >
                            <UserMinus className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Staff operacional (adicionado via Adicionar equipa) */}
          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Staff operacional
              </span>
              <span className="ml-auto text-xs text-slate-400">
                {staffAllocs.length}
              </span>
            </div>
            {staffAllocs.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Nenhum staff adicionado. Use "Adicionar equipa" para importar
                uma equipa.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      NOME
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      FUNÇÃO
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      PAPEL NO PROJECTO
                    </th>
                    <th className="px-5 py-3.5 text-center text-xs font-semibold uppercase tracking-wide text-slate-400">
                      ESTADO
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staffAllocs.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/40">
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {a.staff.fullName}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">
                        {a.staff.role}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">
                        {a.roleOnProject ?? (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${a.staff.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-400"}`}
                        >
                          {a.staff.active ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ── Tarefas ──────────────────────────────────────────────────────────── */}
      {tab === "tasks" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              {tasks.length} tarefa{tasks.length !== 1 ? "s" : ""}
            </p>
            <a
              href={tasksPdfUrl(id)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 h-9 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <FileText className="h-3.5 w-3.5" /> Imprimir PDF
            </a>
          </div>
          {staffAllocs.some((a) => !a.staff.user) && (
            <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Alguns membros da equipa alocada não têm conta de acesso à
              plataforma e por isso não podem ser seleccionados como
              responsáveis por tarefas.
            </p>
          )}

          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            {tasksLoading ? (
              <div className="py-16 text-center text-sm text-slate-400">
                A carregar tarefas…
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="w-12" />
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      TÍTULO
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 w-28">
                      ESTADO
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 w-28">
                      PRIORIDADE
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 w-36">
                      RESPONSÁVEL
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 w-28">
                      PRAZO
                    </th>
                    <th className="w-14 text-center" title="Prova fotográfica">
                      <Camera className="inline h-3.5 w-3.5 text-slate-300" />
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tasks.length === 0 && !showBulkForm && (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-12 text-center text-sm text-slate-400"
                      >
                        Nenhuma tarefa criada.
                      </td>
                    </tr>
                  )}
                  {tasks.map((task) => {
                    const overdue =
                      !!task.dueDate &&
                      task.status !== "DONE" &&
                      new Date(task.dueDate) < new Date();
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
                          onClick={() => setSelectedTaskId(task.id)}
                        >
                          <span
                            className={`font-medium ${task.status === "DONE" ? "line-through text-slate-400" : "text-slate-900"}`}
                          >
                            {task.title}
                          </span>
                          {task.requiresPhotoProof && (
                            <Camera className="inline ml-2 h-3.5 w-3.5 text-amber-400" />
                          )}
                        </td>
                        <td
                          className="px-5 py-3.5 cursor-pointer"
                          onClick={() => setSelectedTaskId(task.id)}
                        >
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${TASK_STATUS_CONFIG[task.status].color}`}
                          >
                            {TASK_STATUS_CONFIG[task.status].label}
                          </span>
                        </td>
                        <td
                          className="px-5 py-3.5 text-xs cursor-pointer"
                          onClick={() => setSelectedTaskId(task.id)}
                        >
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 font-medium ${PRIORITY_CONFIG[task.priority]?.color ?? ""}`}
                          >
                            {PRIORITY_CONFIG[task.priority]?.label ??
                              task.priority}
                          </span>
                        </td>
                        <td
                          className="px-5 py-3.5 text-slate-600 cursor-pointer"
                          onClick={() => setSelectedTaskId(task.id)}
                        >
                          {task.assignee?.name ?? "—"}
                        </td>
                        <td
                          className={`px-5 py-3.5 text-sm cursor-pointer ${overdue ? "text-red-500 font-medium" : "text-slate-500"}`}
                          onClick={() => setSelectedTaskId(task.id)}
                        >
                          {fmtDate(task.dueDate)}
                        </td>
                        <td className="px-2 py-3.5">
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
                        </td>
                      </tr>
                    );
                  })}
                  {showBulkForm &&
                    bulkRows.map((row, i) => (
                      <tr key={`new-${i}`} className="bg-primary/[0.02]">
                        <td className="pl-4 pr-1 py-2">
                          <div className="h-5 w-5 rounded border-2 border-slate-200 bg-white" />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            value={row.title}
                            onChange={(e) =>
                              setBulkField(i, "title", e.target.value)
                            }
                            placeholder="Título da tarefa…"
                            className="w-full h-8 rounded-lg border border-slate-200 px-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <span className="inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium bg-slate-100 text-slate-500">
                            Por fazer
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <select
                            value={row.priority ?? "MEDIUM"}
                            onChange={(e) =>
                              setBulkField(
                                i,
                                "priority",
                                e.target.value as BulkTaskItem["priority"],
                              )
                            }
                            className="w-full h-8 rounded-lg border border-slate-200 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                          >
                            <option value="LOW">Baixa</option>
                            <option value="MEDIUM">Média</option>
                            <option value="HIGH">Alta</option>
                            <option value="URGENT">Urgente</option>
                          </select>
                        </td>
                        <td className="px-3 py-2 min-w-[180px]">
                          <UserSearchCombobox
                            users={assignableTaskUsers}
                            value={row.assigneeId ?? ""}
                            onChange={(v) =>
                              setBulkField(i, "assigneeId", v || undefined)
                            }
                            placeholder="Pesquisar…"
                            emptyLabel="—"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="date"
                            value={row.dueDate ?? ""}
                            onChange={(e) =>
                              setBulkField(
                                i,
                                "dueDate",
                                e.target.value || undefined,
                              )
                            }
                            className="w-full h-8 rounded-lg border border-slate-200 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setBulkField(
                                  i,
                                  "requiresPhotoProof",
                                  !(row.requiresPhotoProof ?? false),
                                )
                              }
                              title="Solicitar prova fotográfica (opcional)"
                              aria-label="Solicitar prova fotográfica (opcional)"
                              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                                row.requiresPhotoProof
                                  ? "bg-amber-50 text-amber-500"
                                  : "text-slate-300 hover:bg-slate-100 hover:text-slate-500"
                              }`}
                            >
                              <Camera className="h-3.5 w-3.5" />
                            </button>
                            {bulkRows.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeBulkRow(i)}
                                className="flex h-6 w-6 items-center justify-center rounded text-slate-300 hover:bg-red-50 hover:text-red-500 transition-colors"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
                <tfoot>
                  {showBulkForm ? (
                    <tr className="border-t border-slate-100 bg-slate-50/40">
                      <td colSpan={7}>
                        {taskError && (
                          <p className="px-5 pt-2 text-xs text-red-500">
                            {taskError}
                          </p>
                        )}
                        <div className="flex items-center justify-between px-4 py-2.5">
                          <button
                            type="button"
                            onClick={addBulkRow}
                            className="flex items-center gap-1.5 text-sm text-primary hover:text-primary/80 transition-colors"
                          >
                            <Plus className="h-4 w-4" /> Adicionar linha
                          </button>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setShowBulkForm(false);
                                setTaskError(null);
                                setBulkRows([
                                  { title: "", priority: "MEDIUM" },
                                ]);
                              }}
                              className="rounded-lg border border-slate-200 px-3 h-8 text-sm text-slate-600 hover:bg-slate-100 transition-colors"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveBulk}
                              disabled={taskBusy}
                              className="rounded-lg bg-primary px-3 h-8 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60 transition-colors"
                            >
                              {taskBusy
                                ? "A gravar…"
                                : `Gravar ${bulkRows.filter((r) => r.title.trim()).length || ""} tarefa${bulkRows.filter((r) => r.title.trim()).length !== 1 ? "s" : ""}`}
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr className="border-t border-slate-100">
                      <td colSpan={7}>
                        <button
                          type="button"
                          onClick={() => {
                            setShowBulkForm(true);
                            setTaskError(null);
                          }}
                          className="w-full flex items-center gap-2 px-5 py-3 text-sm text-slate-400 hover:text-primary hover:bg-slate-50/60 transition-colors"
                        >
                          <Plus className="h-4 w-4" /> Adicionar tarefa
                        </button>
                      </td>
                    </tr>
                  )}
                </tfoot>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ── Documentos ───────────────────────────────────────────────────────── */}
      {tab === "documents" &&
        (() => {
          const DOC_CATEGORIES = [
            "Geral",
            "Contrato",
            "Proposta",
            "Recibo",
            "Relatório",
            "Imagem",
            "Outro",
          ];
          const grouped = DOC_CATEGORIES.reduce<
            Record<string, typeof project.documents>
          >((acc, cat) => {
            const docs = project.documents.filter(
              (d) => (d.category ?? "Geral") === cat,
            );
            if (docs.length > 0) acc[cat] = docs;
            return acc;
          }, {});
          const uncategorised = project.documents.filter(
            (d) => !DOC_CATEGORIES.includes(d.category ?? "Geral"),
          );
          if (uncategorised.length > 0)
            grouped["Outro"] = [...(grouped["Outro"] ?? []), ...uncategorised];

          return (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <Paperclip className="h-4 w-4 text-slate-400" /> Carregar
                  documento
                </h3>
                {uploadError && (
                  <p className="text-xs text-red-500">{uploadError}</p>
                )}
                <div className="flex items-center gap-3 flex-wrap">
                  <select
                    value={pendingDocCategory}
                    onChange={(e) => setPendingDocCategory(e.target.value)}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    {DOC_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={handleUploadDocument}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 h-9 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60 transition-colors"
                  >
                    <Upload className="h-4 w-4" />
                    {uploading ? "A carregar…" : "Escolher ficheiro"}
                  </button>
                  <p className="text-xs text-slate-400">
                    PDF, Word, Excel, imagens — qualquer formato
                  </p>
                </div>
              </div>

              {project.documents.length === 0 ? (
                <div className="rounded-2xl border border-slate-200/80 bg-white py-16 text-center text-sm text-slate-400">
                  Nenhum documento anexado.
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(grouped).map(([cat, docs]) => (
                    <div
                      key={cat}
                      className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden"
                    >
                      <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3 bg-slate-50/60">
                        <FileText className="h-3.5 w-3.5 text-slate-400" />
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {cat}
                        </span>
                        <span className="ml-auto text-xs text-slate-400">
                          {docs.length}
                        </span>
                      </div>
                      <table className="w-full text-sm">
                        <tbody className="divide-y divide-slate-100">
                          {docs.map((doc) => (
                            <tr key={doc.id} className="hover:bg-slate-50/40">
                              <td className="px-5 py-3.5">
                                <a
                                  href={doc.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-2 text-primary hover:underline font-medium"
                                >
                                  <Paperclip className="h-3.5 w-3.5 shrink-0" />
                                  {doc.name}
                                </a>
                              </td>
                              <td className="px-5 py-3.5 text-slate-400 text-xs w-24">
                                {doc.mimeType?.split("/")[1]?.toUpperCase() ??
                                  "—"}
                              </td>
                              <td className="px-5 py-3.5 text-slate-500 text-xs w-32">
                                {fmtDate(doc.createdAt)}
                              </td>
                              <td className="px-4 py-3.5 w-14">
                                <div className="flex items-center justify-end">
                                  <button
                                    type="button"
                                    title="Remover documento"
                                    onClick={() => setRemoveDocConfirm(doc.id)}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

      {/* ── Financeiro ───────────────────────────────────────────────────────── */}
      {tab === "payments" && (
        <div className="space-y-6">
          {missingDocs.length > 0 && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
              <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-800">
                  Documentos obrigatórios em falta
                </p>
                <p className="text-xs text-amber-700 mt-1">
                  {missingDocs.map((d) => d.label).join(", ")}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Fluxo Financeiro
              </h2>
              {!showEntryRows && (
                <button
                  type="button"
                  onClick={() => {
                    setEntryRows([emptyEntryRow()]);
                    setEntryError(null);
                    setShowEntryRows(true);
                  }}
                  className="flex items-center gap-2 rounded-xl bg-primary px-4 h-9 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
                >
                  <Plus className="h-4 w-4" /> Nova entrada
                </button>
              )}
            </div>

            {financialSummary && (
              <div className="grid grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-3">
                  <p className="text-xs text-slate-400">Previsto</p>
                  <p className="text-base font-semibold text-slate-800">
                    {fmtMzn(financialSummary.totalExpected)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-3">
                  <p className="text-xs text-slate-400">Pago</p>
                  <p className="text-base font-semibold text-emerald-600">
                    {fmtMzn(financialSummary.totalPaid)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-3">
                  <p className="text-xs text-slate-400">Saldo em aberto</p>
                  <p className="text-base font-semibold text-amber-600">
                    {fmtMzn(financialSummary.totalOpenBalance)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-3">
                  <p className="text-xs text-slate-400">Despesas extra</p>
                  <p className="text-base font-semibold text-slate-800">
                    {fmtMzn(financialSummary.totalExtraExpenses)}
                  </p>
                </div>
              </div>
            )}

            {financialSummary && financialSummary.bySupplier.length > 0 && (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
                  Previsto vs. Pago por fornecedor
                </p>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={financialSummary.bySupplier}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="supplierName" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => fmtMzn(Number(v))} />
                    <Legend />
                    <Bar
                      dataKey="expectedAmountMzn"
                      name="Previsto"
                      fill="#94a3b8"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="paidAmountMzn"
                      name="Pago"
                      fill="#20943C"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
              {financialLoading ? (
                <div className="py-16 text-center text-sm text-slate-400">
                  A carregar…
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                          FORNECEDOR
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                          DESCRIÇÃO
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                          FATURA
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                          PREVISTO
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                          PAGO
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                          SALDO
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                          ESTADO
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                          DESPESAS EXTRA
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                          OBSERVAÇÕES
                        </th>
                        <th className="w-10" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {financialEntries.length === 0 && !showEntryRows && (
                        <tr>
                          <td
                            colSpan={10}
                            className="py-12 text-center text-sm text-slate-400"
                          >
                            Nenhuma entrada financeira registada.
                          </td>
                        </tr>
                      )}
                      {financialEntries.map((e) => (
                        <tr key={e.id} className="hover:bg-slate-50/40">
                          <td className="px-4 py-3 font-medium text-slate-800">
                            {e.supplierName}
                          </td>
                          <td className="px-4 py-3 text-slate-500 max-w-[160px] truncate">
                            {e.description ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            {e.invoiceNumber ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-700">
                            {fmtMzn(e.expectedAmountMzn)}
                          </td>
                          <td className="px-4 py-3 text-right text-emerald-600">
                            {fmtMzn(e.paidAmountMzn)}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-amber-600">
                            {fmtMzn(e.openBalanceMzn)}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex rounded-full px-2 py-0.5 text-xs font-medium bg-slate-100 text-slate-600">
                              {e.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right text-slate-500">
                            {e.extraExpensesMzn
                              ? fmtMzn(e.extraExpensesMzn)
                              : "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-500 max-w-[160px] truncate">
                            {e.notes ?? "—"}
                          </td>
                          <td className="px-2 py-3">
                            <button
                              type="button"
                              onClick={async () => {
                                if (
                                  !window.confirm(
                                    "Eliminar esta entrada financeira?",
                                  )
                                )
                                  return;
                                await deleteFinancialEntry(id, e.id);
                                reloadFinancial();
                              }}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {showEntryRows &&
                        entryRows.map((row, i) => (
                          <tr
                            key={`entry-new-${i}`}
                            className="bg-primary/[0.02]"
                          >
                            <td className="px-2 py-2">
                              <input
                                value={row.supplierName}
                                onChange={(e) =>
                                  setEntryField(
                                    i,
                                    "supplierName",
                                    e.target.value,
                                  )
                                }
                                placeholder="Fornecedor…"
                                className="w-full h-8 rounded-lg border border-slate-200 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                value={row.description}
                                onChange={(e) =>
                                  setEntryField(
                                    i,
                                    "description",
                                    e.target.value,
                                  )
                                }
                                placeholder="Descrição…"
                                className="w-full h-8 rounded-lg border border-slate-200 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                value={row.invoiceNumber}
                                onChange={(e) =>
                                  setEntryField(
                                    i,
                                    "invoiceNumber",
                                    e.target.value,
                                  )
                                }
                                placeholder="Nº fatura"
                                className="w-full h-8 rounded-lg border border-slate-200 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={row.expectedAmountMzn}
                                onChange={(e) =>
                                  setEntryField(
                                    i,
                                    "expectedAmountMzn",
                                    e.target.value,
                                  )
                                }
                                placeholder="0.00"
                                className="w-full h-8 rounded-lg border border-slate-200 px-2 text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary/20"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={row.paidAmountMzn}
                                onChange={(e) =>
                                  setEntryField(
                                    i,
                                    "paidAmountMzn",
                                    e.target.value,
                                  )
                                }
                                placeholder="0.00"
                                className="w-full h-8 rounded-lg border border-slate-200 px-2 text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary/20"
                              />
                            </td>
                            <td className="px-2 py-2 text-right text-xs text-slate-400">
                              {row.expectedAmountMzn
                                ? fmtMzn(
                                    Number(row.expectedAmountMzn) -
                                      Number(row.paidAmountMzn || 0),
                                  )
                                : "—"}
                            </td>
                            <td className="px-2 py-2">
                              <select
                                value={row.status}
                                onChange={(e) =>
                                  setEntryField(
                                    i,
                                    "status",
                                    e.target.value as FinancialEntryStatus,
                                  )
                                }
                                className="w-full h-8 rounded-lg border border-slate-200 px-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
                              >
                                <option value="PENDENTE">Pendente</option>
                                <option value="PARCIAL">Parcial</option>
                                <option value="PAGO">Pago</option>
                                <option value="ATRASADO">Atrasado</option>
                              </select>
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={row.extraExpensesMzn}
                                onChange={(e) =>
                                  setEntryField(
                                    i,
                                    "extraExpensesMzn",
                                    e.target.value,
                                  )
                                }
                                placeholder="0.00"
                                className="w-full h-8 rounded-lg border border-slate-200 px-2 text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary/20"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                value={row.notes}
                                onChange={(e) =>
                                  setEntryField(i, "notes", e.target.value)
                                }
                                placeholder="Observações…"
                                className="w-full h-8 rounded-lg border border-slate-200 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                              />
                            </td>
                            <td className="px-2 py-2">
                              {entryRows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeEntryRow(i)}
                                  className="flex h-7 w-7 items-center justify-center rounded text-slate-300 hover:bg-red-50 hover:text-red-500 transition-colors"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                    {showEntryRows && (
                      <tfoot>
                        <tr className="border-t border-slate-100 bg-slate-50/40">
                          <td colSpan={10}>
                            {entryError && (
                              <p className="px-4 pt-2 text-xs text-red-500">
                                {entryError}
                              </p>
                            )}
                            <div className="flex items-center justify-between px-3 py-2.5">
                              <button
                                type="button"
                                onClick={addEntryRow}
                                className="flex items-center gap-1.5 text-sm text-primary hover:text-primary/80 transition-colors"
                              >
                                <Plus className="h-4 w-4" /> Adicionar linha
                              </button>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowEntryRows(false);
                                    setEntryError(null);
                                    setEntryRows([emptyEntryRow()]);
                                  }}
                                  className="rounded-lg border border-slate-200 px-3 h-8 text-sm text-slate-600 hover:bg-slate-100 transition-colors"
                                >
                                  Cancelar
                                </button>
                                <button
                                  type="button"
                                  onClick={handleSaveEntryRows}
                                  disabled={entryBusy}
                                  className="rounded-lg bg-primary px-3 h-8 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60 transition-colors"
                                >
                                  {entryBusy ? "A gravar…" : "Gravar"}
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Total recebido do cliente:{" "}
                  <span className="font-semibold text-slate-800">
                    {new Intl.NumberFormat("pt-MZ", {
                      style: "currency",
                      currency: "MZN",
                      minimumFractionDigits: 0,
                    }).format(
                      payments.reduce((s, p) => s + Number(p.amountMzn), 0),
                    )}
                  </span>
                </p>
              </div>
              {!showPayRows && (
                <button
                  type="button"
                  onClick={() => {
                    setPayRows([emptyPayRow()]);
                    setPayError(null);
                    setShowPayRows(true);
                  }}
                  className="flex items-center gap-2 rounded-xl bg-primary px-4 h-9 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
                >
                  <Plus className="h-4 w-4" /> Registar pagamento
                </button>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
              {paymentsLoading ? (
                <div className="py-16 text-center text-sm text-slate-400">
                  A carregar…
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                          DATA
                        </th>
                        <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                          VALOR
                        </th>
                        <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                          REFERÊNCIA
                        </th>
                        <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                          NOTAS
                        </th>
                        <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                          COMPROVATIVO
                        </th>
                        <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                          REGISTADO POR
                        </th>
                        <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-400"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.length === 0 && !showPayRows && (
                        <tr>
                          <td
                            colSpan={7}
                            className="py-12 text-center text-sm text-slate-400"
                          >
                            Nenhum pagamento registado.
                          </td>
                        </tr>
                      )}
                      {payments.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/40">
                          <td className="px-5 py-3.5 text-slate-700">
                            {fmtDate(p.paidAt)}
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-slate-900">
                            {new Intl.NumberFormat("pt-MZ", {
                              style: "currency",
                              currency: "MZN",
                              minimumFractionDigits: 0,
                            }).format(Number(p.amountMzn))}
                          </td>
                          <td className="px-5 py-3.5 text-slate-500">
                            {p.reference ?? "—"}
                          </td>
                          <td className="px-5 py-3.5 text-slate-500 max-w-xs truncate">
                            {p.notes ?? "—"}
                          </td>
                          <td className="px-5 py-3.5">
                            {p.documentUrl ? (
                              <a
                                href={p.documentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1.5 text-primary hover:underline text-xs font-medium"
                              >
                                <Paperclip className="h-3.5 w-3.5 shrink-0" />
                                {p.documentName ?? "Ver ficheiro"}
                              </a>
                            ) : (
                              <span className="text-slate-300 text-xs">—</span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-slate-500">
                            {p.user.name}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={async () => {
                                  if (
                                    !window.confirm("Eliminar este pagamento?")
                                  )
                                    return;
                                  await deleteClientPayment(id, p.id);
                                  setPayments((prev) =>
                                    prev.filter((x) => x.id !== p.id),
                                  );
                                  reloadProject();
                                }}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {showPayRows &&
                        payRows.map((row, i) => (
                          <tr
                            key={`pay-new-${i}`}
                            className="bg-primary/[0.02]"
                          >
                            <td className="px-2 py-2">
                              <input
                                type="date"
                                value={row.paidAt}
                                onChange={(e) =>
                                  setPayField(i, "paidAt", e.target.value)
                                }
                                className="w-full h-8 rounded-lg border border-slate-200 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={row.amountMzn}
                                onChange={(e) =>
                                  setPayField(i, "amountMzn", e.target.value)
                                }
                                placeholder="0.00"
                                className="w-full h-8 rounded-lg border border-slate-200 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                value={row.reference}
                                onChange={(e) =>
                                  setPayField(i, "reference", e.target.value)
                                }
                                placeholder="Ex: TRF-2024-001"
                                className="w-full h-8 rounded-lg border border-slate-200 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                value={row.notes}
                                onChange={(e) =>
                                  setPayField(i, "notes", e.target.value)
                                }
                                placeholder="Notas…"
                                className="w-full h-8 rounded-lg border border-slate-200 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="file"
                                id={`pay-receipt-${i}`}
                                className="hidden"
                                onChange={(e) =>
                                  setPayField(
                                    i,
                                    "receiptFile",
                                    e.target.files?.[0] ?? null,
                                  )
                                }
                              />
                              <label
                                htmlFor={`pay-receipt-${i}`}
                                className="flex items-center gap-1.5 h-8 rounded-lg border border-dashed border-slate-300 px-2 text-xs text-slate-500 hover:bg-slate-50 cursor-pointer transition-colors truncate"
                              >
                                <Paperclip className="h-3 w-3 shrink-0" />
                                {row.receiptFile
                                  ? row.receiptFile.name
                                  : "Anexar"}
                              </label>
                            </td>
                            <td />
                            <td className="px-2 py-2">
                              {payRows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removePayRow(i)}
                                  className="flex h-7 w-7 items-center justify-center rounded text-slate-300 hover:bg-red-50 hover:text-red-500 transition-colors"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                    {showPayRows && (
                      <tfoot>
                        <tr className="border-t border-slate-100 bg-slate-50/40">
                          <td colSpan={7}>
                            {payError && (
                              <p className="px-4 pt-2 text-xs text-red-500">
                                {payError}
                              </p>
                            )}
                            <div className="flex items-center justify-between px-3 py-2.5">
                              <button
                                type="button"
                                onClick={addPayRow}
                                className="flex items-center gap-1.5 text-sm text-primary hover:text-primary/80 transition-colors"
                              >
                                <Plus className="h-4 w-4" /> Adicionar linha
                              </button>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowPayRows(false);
                                    setPayError(null);
                                    setPayRows([emptyPayRow()]);
                                  }}
                                  className="rounded-lg border border-slate-200 px-3 h-8 text-sm text-slate-600 hover:bg-slate-100 transition-colors"
                                >
                                  Cancelar
                                </button>
                                <button
                                  type="button"
                                  onClick={handleSavePayRows}
                                  disabled={payBusy}
                                  className="rounded-lg bg-primary px-3 h-8 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60 transition-colors"
                                >
                                  {payBusy ? "A gravar…" : "Gravar"}
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Modais ───────────────────────────────────────────────────────────── */}

      {selectedTaskId && (
        <TaskDetailModal
          taskId={selectedTaskId}
          onClose={() => setSelectedTaskId(null)}
          onUpdated={(updated) =>
            setTasks((prev) =>
              prev.map((t) => (t.id === updated.id ? updated : t)),
            )
          }
          onDeleted={(deletedId) => {
            setTasks((prev) => prev.filter((t) => t.id !== deletedId));
            setSelectedTaskId(null);
          }}
        />
      )}

      <ConfirmModal
        open={!!removeMemberConfirm}
        title="Remover membro"
        message="Remover este membro da equipa do projecto?"
        confirmLabel="Remover"
        variant="danger"
        onConfirm={() =>
          removeMemberConfirm && handleRemoveMember(removeMemberConfirm)
        }
        onCancel={() => setRemoveMemberConfirm(null)}
      />

      <ConfirmModal
        open={!!removeDocConfirm}
        title="Remover documento"
        message="Remover este documento do projecto?"
        confirmLabel="Remover"
        variant="danger"
        onConfirm={() =>
          removeDocConfirm && handleRemoveDocument(removeDocConfirm)
        }
        onCancel={() => setRemoveDocConfirm(null)}
      />
    </div>
  );
}
