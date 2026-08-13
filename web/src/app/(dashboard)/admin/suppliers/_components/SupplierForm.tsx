"use client";

import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import {
  FieldError,
  FieldInput,
  FieldLabel,
  FieldTextarea,
} from "@/components/ui/form-fields";

// ── Types ──────────────────────────────────────────────────────────────────

export type Subcategory =
  | "LOGISTICS"
  | "AV"
  | "DECORATION"
  | "CATERING"
  | "GRAPHICS";

export interface SupplierFormData {
  name: string;
  contactName: string;
  email: string;
  phone: string;
  subcategories: Subcategory[];
  notes: string;
}

export const SUBCATEGORIES: { value: Subcategory; label: string }[] = [
  { value: "LOGISTICS", label: "Logística" },
  { value: "AV", label: "Audiovisual" },
  { value: "DECORATION", label: "Decoração" },
  { value: "CATERING", label: "Catering" },
  { value: "GRAPHICS", label: "Gráficos" },
];

export const INITIAL_FORM: SupplierFormData = {
  name: "",
  contactName: "",
  email: "",
  phone: "",
  subcategories: [],
  notes: "",
};

// ── Componente ─────────────────────────────────────────────────────────────

interface Props {
  mode: "create" | "edit";
  initialData?: Partial<SupplierFormData>;
  submitting?: boolean;
  onSubmit: (data: SupplierFormData) => void;
  onCancel: () => void;
}

export function SupplierForm({
  mode,
  initialData,
  submitting,
  onSubmit,
  onCancel,
}: Props) {
  const [form, setForm] = useState<SupplierFormData>({
    ...INITIAL_FORM,
    ...initialData,
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof SupplierFormData, string>>
  >({});

  function set<K extends keyof SupplierFormData>(
    field: K,
    value: SupplierFormData[K],
  ) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function toggleSub(s: Subcategory) {
    setForm((f) => ({
      ...f,
      subcategories: f.subcategories.includes(s)
        ? f.subcategories.filter((x) => x !== s)
        : [...f.subcategories, s],
    }));
  }

  function validate() {
    const errs: Partial<Record<keyof SupplierFormData, string>> = {};
    if (!form.name.trim()) errs.name = "O nome é obrigatório";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit() {
    if (validate()) onSubmit(form);
  }

  return (
    <div className="space-y-6 max-w-full">
      {/* Voltar */}
      <button
        type="button"
        onClick={onCancel}
        className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
      >
        <ChevronLeft className="h-4 w-4" /> Voltar aos fornecedores
      </button>

      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          {mode === "create" ? "Novo fornecedor" : "Editar fornecedor"}
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          {mode === "create"
            ? "Preencha os dados do novo fornecedor."
            : "Actualize os dados do fornecedor."}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-5">
        {/* Nome */}
        <div>
          <FieldLabel>Nome da empresa</FieldLabel>
          <FieldInput
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="Ex: SoundPro Moçambique"
          />
          <FieldError msg={errors.name} />
        </div>

        {/* Contacto */}
        <div>
          <FieldLabel optional>Nome do contacto</FieldLabel>
          <FieldInput
            value={form.contactName}
            onChange={(e) => set("contactName", e.target.value)}
            placeholder="Ex: Hélder Mussa"
          />
        </div>

        {/* Email + Telefone */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel optional>Email</FieldLabel>
            <FieldInput
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="geral@empresa.mz"
            />
          </div>
          <div>
            <FieldLabel optional>Telefone</FieldLabel>
            <FieldInput
              type="tel"
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="+258 84 000 0000"
            />
          </div>
        </div>

        {/* Subcategorias */}
        <div>
          <FieldLabel optional>Subcategorias</FieldLabel>
          <div className="flex flex-wrap gap-2 mt-1">
            {SUBCATEGORIES.map((s) => {
              const active = form.subcategories.includes(s.value);
              return (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => toggleSub(s.value)}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-slate-200 text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notas */}
        <div>
          <FieldLabel optional>Notas</FieldLabel>
          <FieldTextarea
            rows={3}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Observações sobre este fornecedor…"
          />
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
              ? "Criar fornecedor"
              : "Guardar alterações"}
        </button>
      </div>
    </div>
  );
}
