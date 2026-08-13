"use client";

import { ChevronLeft, Search, Trash2, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  FieldError,
  FieldInput,
  FieldLabel,
} from "@/components/ui/form-fields";
import type { StaffListItem } from "@/lib/types";

// ── Tipos ─────────────────────────────────────────────────────────────────

export interface TeamFormData {
  name: string;
  memberIds: string[];
}

const INITIAL: TeamFormData = { name: "", memberIds: [] };

const fmtMZN = (v: number) =>
  new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    maximumFractionDigits: 0,
  }).format(v);

// ── Member Picker ─────────────────────────────────────────────────────────

function MemberPicker({
  available,
  onAdd,
}: {
  available: StaffListItem[];
  onAdd: (s: StaffListItem) => void;
}) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function h(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const filtered = search.trim()
    ? available
        .filter(
          (s) =>
            s.fullName.toLowerCase().includes(search.toLowerCase()) ||
            s.role.toLowerCase().includes(search.toLowerCase()),
        )
        .slice(0, 8)
    : available.slice(0, 8);

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={search}
          placeholder="Pesquisar colaborador…"
          onChange={(e) => {
            setSearch(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        />
      </div>
      {open && filtered.length > 0 && (
        <div className="absolute z-50 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
          {filtered.map((s) => (
            <button
              key={s.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onAdd(s);
                setSearch("");
                setOpen(false);
              }}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 transition-colors"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {s.fullName
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">
                  {s.fullName}
                </p>
                <p className="text-xs text-slate-400 truncate">{s.role}</p>
              </div>
              <span
                className={`ml-auto shrink-0 text-xs font-medium px-2 py-0.5 rounded-full ${
                  s.employmentType === "EMPLOYEE"
                    ? "bg-blue-50 text-blue-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {s.employmentType === "EMPLOYEE" ? "Efectivo" : "Freelancer"}
              </span>
            </button>
          ))}
        </div>
      )}
      {open && search.trim() && filtered.length === 0 && (
        <div className="absolute z-50 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg px-4 py-3 text-sm text-slate-400">
          Nenhum colaborador encontrado.
        </div>
      )}
    </div>
  );
}

// ── Formulário ────────────────────────────────────────────────────────────

interface Props {
  mode: "create" | "edit";
  initialData?: Partial<TeamFormData>;
  allStaff: StaffListItem[];
  submitting?: boolean;
  onSubmit: (data: TeamFormData) => void;
  onCancel: () => void;
}

export function TeamForm({
  mode,
  initialData,
  allStaff,
  submitting,
  onSubmit,
  onCancel,
}: Props) {
  const [form, setForm] = useState<TeamFormData>({
    ...INITIAL,
    ...initialData,
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof TeamFormData, string>>
  >({});

  const members = allStaff.filter((s) => form.memberIds.includes(s.id));
  const available = allStaff.filter(
    (s) => !form.memberIds.includes(s.id) && s.active,
  );
  const totalCost = members.reduce((sum, s) => sum + Number(s.dailyCostMzn), 0);

  function addMember(s: StaffListItem) {
    setForm((f) => ({ ...f, memberIds: [...f.memberIds, s.id] }));
  }

  function removeMember(id: string) {
    setForm((f) => ({ ...f, memberIds: f.memberIds.filter((m) => m !== id) }));
  }

  function validate() {
    const errs: Partial<Record<keyof TeamFormData, string>> = {};
    if (!form.name.trim()) errs.name = "O nome é obrigatório";
    if (form.memberIds.length === 0)
      errs.memberIds = "Adicione pelo menos um membro";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onCancel}
        className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
      >
        <ChevronLeft className="h-4 w-4" />
        {mode === "create" ? "Voltar às equipas" : "Voltar à equipa"}
      </button>

      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          {mode === "create" ? "Nova equipa" : "Editar equipa"}
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          {mode === "create"
            ? "Crie uma equipa e adicione os membros."
            : "Actualize o nome e os membros da equipa."}
        </p>
      </div>

      {/* Nome */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-700">Identificação</h2>
        <div>
          <FieldLabel>Nome da equipa</FieldLabel>
          <FieldInput
            value={form.name}
            onChange={(e) => {
              setForm((f) => ({ ...f, name: e.target.value }));
              setErrors((e2) => ({ ...e2, name: undefined }));
            }}
            placeholder="Ex: Equipa AV Principal"
          />
          <FieldError msg={errors.name} />
        </div>
      </div>

      {/* Membros */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-slate-400" />
          <h2 className="text-sm font-semibold text-slate-700">Membros</h2>
          {members.length > 0 && (
            <span className="ml-auto text-xs text-slate-400">
              {members.length} membro{members.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        <MemberPicker available={available} onAdd={addMember} />
        <FieldError msg={errors.memberIds} />

        {members.length > 0 ? (
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60">
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Colaborador
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Função
                  </th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Custo/dia
                  </th>
                  <th className="px-4 py-2.5 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {s.fullName}
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">
                      {s.role}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700 tabular-nums">
                      {fmtMZN(Number(s.dailyCostMzn))}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => removeMember(s.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 hover:bg-red-50 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50/60">
                  <td
                    colSpan={2}
                    className="px-4 py-2.5 text-xs font-semibold text-slate-500"
                  >
                    Total diário
                  </td>
                  <td className="px-4 py-2.5 text-right text-sm font-semibold text-slate-900 tabular-nums">
                    {fmtMZN(totalCost)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <p className="text-center py-6 text-sm text-slate-400">
            Nenhum membro adicionado.
          </p>
        )}
      </div>

      {/* Acções */}
      <div className="flex items-center justify-end gap-2 pb-6">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={() => validate() && onSubmit(form)}
          disabled={submitting}
          className="rounded-xl bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {submitting
            ? "A guardar…"
            : mode === "create"
              ? "Criar equipa"
              : "Guardar alterações"}
        </button>
      </div>
    </div>
  );
}
