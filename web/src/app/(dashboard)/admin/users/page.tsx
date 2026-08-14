"use client";

import { KeyRound, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AlertModal } from "@/components/ui/alert-modal";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import {
  FieldError,
  FieldInput,
  FieldLabel,
} from "@/components/ui/form-fields";
import {
  createUser,
  deleteUser,
  listUsers,
  ROLE_LABEL,
  resetPassword,
  STATUS_COLOR,
  STATUS_LABEL,
  type User,
  type UserRole,
  type UserStatus,
  updateUser,
} from "@/lib/users-api";

const ALL_ROLES = Object.keys(ROLE_LABEL) as UserRole[];
const ALL_STATUSES = Object.keys(STATUS_LABEL) as UserStatus[];

// ── User form modal ──────────────────────────────────────────────────────────

interface UserFormData {
  name: string;
  email: string;
  role: UserRole | "";
  phone: string;
  functionalArea: string;
}

const EMPTY_FORM: UserFormData = {
  name: "",
  email: "",
  role: "",
  phone: "",
  functionalArea: "",
};

function UserModal({
  user,
  onClose,
  onSaved,
}: {
  user: User | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!user;
  const [form, setForm] = useState<UserFormData>(
    user
      ? {
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone ?? "",
          functionalArea: user.functionalArea ?? "",
        }
      : EMPTY_FORM,
  );
  const [errors, setErrors] = useState<
    Partial<Record<keyof UserFormData, string>>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  function set<K extends keyof UserFormData>(field: K, value: UserFormData[K]) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function validate() {
    const errs: Partial<Record<keyof UserFormData, string>> = {};
    if (!form.name.trim()) errs.name = "O nome é obrigatório";
    if (!isEdit && !form.email.trim()) errs.email = "O email é obrigatório";
    if (!form.role) errs.role = "Seleccione um role";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setApiError(null);
    try {
      if (user) {
        await updateUser(user.id, {
          name: form.name.trim(),
          role: form.role as UserRole,
          phone: form.phone.trim() || null,
          functionalArea: form.functionalArea.trim() || null,
        });
      } else {
        await createUser({
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role as UserRole,
          phone: form.phone.trim() || undefined,
          functionalArea: form.functionalArea.trim() || undefined,
        });
      }
      onSaved();
    } catch (e: unknown) {
      setApiError(e instanceof Error ? e.message : "Erro ao guardar.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? "Editar utilizador" : "Novo utilizador"}
    >
      {/* Backdrop: clique fecha, mas o botão "Cancelar" cobre o caso
          acessível — fora da árvore de acessibilidade. */}
      <div
        className="absolute inset-0 bg-black/40"
        aria-hidden="true"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            {isEdit ? "Editar utilizador" : "Novo utilizador"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <FieldLabel>Nome</FieldLabel>
              <FieldInput
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="Nome completo"
                autoFocus
              />
              <FieldError msg={errors.name} />
            </div>

            {!isEdit && (
              <div className="col-span-2">
                <FieldLabel>Email</FieldLabel>
                <FieldInput
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="email@empresa.com"
                />
                <FieldError msg={errors.email} />
              </div>
            )}

            <div>
              <FieldLabel>Role</FieldLabel>
              <select
                value={form.role}
                onChange={(e) => set("role", e.target.value as UserRole | "")}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
              >
                <option value="">Seleccionar…</option>
                {ALL_ROLES.filter(
                  (r) => r !== "SUPER_ADMIN" && r !== "CLIENT",
                ).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </select>
              <FieldError msg={errors.role} />
            </div>

            <div>
              <FieldLabel optional>Área funcional</FieldLabel>
              <FieldInput
                value={form.functionalArea}
                onChange={(e) => set("functionalArea", e.target.value)}
                placeholder="Ex: Operações"
              />
            </div>

            <div className="col-span-2">
              <FieldLabel optional>Telefone</FieldLabel>
              <FieldInput
                type="tel"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="+258 8X XXX XXXX"
              />
            </div>
          </div>

          {!isEdit && (
            <p className="text-xs text-slate-400">
              Será gerada uma palavra-passe temporária e enviada por email ao
              utilizador.
            </p>
          )}

          {apiError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {apiError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {submitting
                ? "A guardar…"
                : isEdit
                  ? "Guardar"
                  : "Criar utilizador"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [statusFilter, setStatusFilter] = useState<UserStatus | "">("");

  const [modalUser, setModalUser] = useState<User | null | undefined>(
    undefined,
  );
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [resetting, setResetting] = useState(false);
  const [alertMsg, setAlertMsg] = useState<string | null>(null);

  const fetchUsers = useCallback(() => {
    setLoading(true);
    setError(null);
    listUsers({
      search: search || undefined,
      role: roleFilter || undefined,
      status: statusFilter || undefined,
      limit: 50,
    })
      .then((res) => {
        setUsers(res.data);
        setTotal(res.meta.total);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [search, roleFilter, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteUser(deleteTarget.id);
      setDeleteTarget(null);
      fetchUsers();
    } catch (err) {
      setAlertMsg(
        err instanceof Error ? err.message : "Erro ao eliminar utilizador.",
      );
    } finally {
      setDeleting(false);
    }
  }

  async function confirmReset() {
    if (!resetTarget) return;
    setResetting(true);
    try {
      await resetPassword(resetTarget.id);
      setResetTarget(null);
    } catch (err) {
      setAlertMsg(
        err instanceof Error ? err.message : "Erro ao redefinir senha.",
      );
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por nome ou email…"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as UserRole | "")}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        >
          <option value="">Todos os roles</option>
          {ALL_ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as UserStatus | "")}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        >
          <option value="">Todos os estados</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setModalUser(null)}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" /> Novo utilizador
        </button>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                NOME
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                EMAIL
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                ROLE
              </th>
              <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                ESTADO
              </th>
              <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                ACÇÕES
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-16 text-center text-sm text-slate-400"
                >
                  A carregar…
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-16 text-center text-sm text-red-500"
                >
                  {error}
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-16 text-center text-sm text-slate-400"
                >
                  Nenhum utilizador encontrado.
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr
                  key={u.id}
                  className="hover:bg-slate-50/60 transition-colors"
                >
                  <td className="px-5 py-4 font-medium text-slate-800">
                    {u.name}
                  </td>
                  <td className="px-5 py-4 text-slate-500">{u.email}</td>
                  <td className="px-5 py-4 text-slate-600">
                    {ROLE_LABEL[u.role]}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLOR[u.status]}`}
                    >
                      {STATUS_LABEL[u.status]}
                    </span>
                  </td>
                  <td className="px-3 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setResetTarget(u)}
                        title="Redefinir palavra-passe"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                      >
                        <KeyRound className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalUser(u)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                        aria-label="Editar"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(u)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                        aria-label="Suspender"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {total > 50 && (
        <p className="text-center text-sm text-slate-400">
          A mostrar 50 de {total} utilizadores. Refine a pesquisa para ver mais.
        </p>
      )}

      {/* Create / edit modal */}
      {modalUser !== undefined && (
        <UserModal
          user={modalUser}
          onClose={() => setModalUser(undefined)}
          onSaved={() => {
            setModalUser(undefined);
            fetchUsers();
          }}
        />
      )}

      <AlertModal
        open={!!alertMsg}
        message={alertMsg ?? ""}
        onClose={() => setAlertMsg(null)}
      />

      {/* Confirm suspend */}
      <ConfirmModal
        open={!!deleteTarget}
        title="Suspender utilizador"
        message={`Tem a certeza que pretende suspender ${deleteTarget?.name}? O utilizador perderá acesso imediatamente.`}
        confirmLabel="Suspender"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Confirm reset password */}
      <ConfirmModal
        open={!!resetTarget}
        title="Redefinir palavra-passe"
        message={`Será gerada uma nova palavra-passe temporária e enviada por email para ${resetTarget?.email}.`}
        confirmLabel="Redefinir"
        variant="default"
        loading={resetting}
        onConfirm={confirmReset}
        onCancel={() => setResetTarget(null)}
      />
    </div>
  );
}
