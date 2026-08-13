"use client";

import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import {
  FieldError,
  FieldInput,
  FieldLabel,
  FieldTextarea,
} from "@/components/ui/form-fields";
import type { StaffEmploymentType } from "@/lib/types";

// ── Types ──────────────────────────────────────────────────────────────────

export interface StaffFormData {
  fullName: string;
  role: string;
  employmentType: StaffEmploymentType | "";
  dailyCostMzn: string;
  active: boolean;
  phone: string;
  email: string;
  availability: string;
}

export const INITIAL_FORM: StaffFormData = {
  fullName: "",
  role: "",
  employmentType: "",
  dailyCostMzn: "",
  active: true,
  phone: "",
  email: "",
  availability: "",
};

// ── Componente ─────────────────────────────────────────────────────────────

interface Props {
  mode: "create" | "edit";
  initialData?: Partial<StaffFormData>;
  submitting?: boolean;
  onSubmit: (data: StaffFormData) => void;
  onCancel: () => void;
}

export function StaffForm({
  mode,
  initialData,
  submitting,
  onSubmit,
  onCancel,
}: Props) {
  const [form, setForm] = useState<StaffFormData>({
    ...INITIAL_FORM,
    ...initialData,
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof StaffFormData, string>>
  >({});

  function set<K extends keyof StaffFormData>(
    field: K,
    value: StaffFormData[K],
  ) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function validate() {
    const errs: Partial<Record<keyof StaffFormData, string>> = {};
    if (!form.fullName.trim()) errs.fullName = "O nome é obrigatório";
    if (!form.role.trim()) errs.role = "A função é obrigatória";
    if (!form.employmentType)
      errs.employmentType = "O tipo de vínculo é obrigatório";
    if (
      !form.dailyCostMzn.trim() ||
      isNaN(Number(form.dailyCostMzn)) ||
      Number(form.dailyCostMzn) < 0
    )
      errs.dailyCostMzn = "Insira um custo diário válido";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit() {
    if (validate()) onSubmit(form);
  }

  return (
    <div className="space-y-6">
      {/* Voltar */}
      <button
        type="button"
        onClick={onCancel}
        className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
      >
        <ChevronLeft className="h-4 w-4" /> Voltar ao staff
      </button>

      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          {mode === "create"
            ? "Novo membro de staff"
            : "Editar membro de staff"}
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          {mode === "create"
            ? "Preencha os dados do novo colaborador."
            : "Actualize os dados do colaborador."}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-5">
        {/* Nome + Função */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel>Nome completo</FieldLabel>
            <FieldInput
              value={form.fullName}
              onChange={(e) => set("fullName", e.target.value)}
              placeholder="Ex: Carlos Nhantumbo"
            />
            <FieldError msg={errors.fullName} />
          </div>
          <div>
            <FieldLabel>Função operacional</FieldLabel>
            <FieldInput
              value={form.role}
              onChange={(e) => set("role", e.target.value)}
              placeholder="Ex: Técnico de som"
            />
            <FieldError msg={errors.role} />
          </div>
        </div>

        {/* Tipo de vínculo + Custo diário */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel>Tipo de vínculo</FieldLabel>
            <select
              value={form.employmentType}
              onChange={(e) =>
                set(
                  "employmentType",
                  e.target.value as StaffEmploymentType | "",
                )
              }
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
            >
              <option value="">Seleccionar…</option>
              <option value="EMPLOYEE">Funcionário</option>
              <option value="FREELANCER">Freelancer</option>
            </select>
            <FieldError msg={errors.employmentType} />
          </div>
          <div>
            <FieldLabel>Custo diário (MZN)</FieldLabel>
            <FieldInput
              type="number"
              min="0"
              step="100"
              value={form.dailyCostMzn}
              onChange={(e) => set("dailyCostMzn", e.target.value)}
              placeholder="Ex: 4500"
            />
            <FieldError msg={errors.dailyCostMzn} />
          </div>
        </div>

        {/* Telefone + Email */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel optional>Telefone</FieldLabel>
            <FieldInput
              type="tel"
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="+258 84 000 0000"
            />
          </div>
          <div>
            <FieldLabel optional>Email</FieldLabel>
            <FieldInput
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="colaborador@empresa.com"
            />
          </div>
        </div>

        {/* Disponibilidade */}
        <div>
          <FieldLabel optional>Disponibilidade</FieldLabel>
          <FieldInput
            value={form.availability}
            onChange={(e) => set("availability", e.target.value)}
            placeholder="Ex: Indisponível 10–20 Jul, disponível fins de semana…"
          />
        </div>

        {/* Estado activo */}
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            role="switch"
            aria-checked={form.active}
            onClick={() => set("active", !form.active)}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none ${
              form.active ? "bg-primary" : "bg-slate-200"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition-transform ${
                form.active ? "translate-x-4" : "translate-x-0"
              }`}
            />
          </button>
          <span className="text-sm text-slate-700">
            {form.active ? "Colaborador activo" : "Colaborador inactivo"}
          </span>
        </div>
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
          onClick={handleSubmit}
          disabled={submitting}
          className="rounded-xl bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {submitting
            ? "A guardar…"
            : mode === "create"
              ? "Adicionar colaborador"
              : "Guardar alterações"}
        </button>
      </div>
    </div>
  );
}
