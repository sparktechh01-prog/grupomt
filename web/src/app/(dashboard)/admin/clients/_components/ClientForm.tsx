"use client";

import { ChevronLeft, X } from "lucide-react";
import { useState } from "react";
import {
  FieldError,
  FieldInput,
  FieldLabel,
  FieldTextarea,
} from "@/components/ui/form-fields";
import type { Tag } from "@/lib/types";

// ── Types ──────────────────────────────────────────────────────────────────

export interface ClientFormData {
  name: string;
  company: string;
  nuit: string;
  email: string;
  phone: string;
  notes: string;
  tagIds: string[];
}

export const INITIAL_FORM: ClientFormData = {
  name: "",
  company: "",
  nuit: "",
  email: "",
  phone: "",
  notes: "",
  tagIds: [],
};

// ── Componente ─────────────────────────────────────────────────────────────

interface Props {
  mode: "create" | "edit";
  initialData?: Partial<ClientFormData>;
  allTags?: Tag[];
  submitting?: boolean;
  onSubmit: (data: ClientFormData) => void;
  onCancel: () => void;
}

export function ClientForm({
  mode,
  initialData,
  allTags = [],
  submitting,
  onSubmit,
  onCancel,
}: Props) {
  const [form, setForm] = useState<ClientFormData>({
    ...INITIAL_FORM,
    ...initialData,
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof ClientFormData, string>>
  >({});

  function set<K extends keyof ClientFormData>(
    field: K,
    value: ClientFormData[K],
  ) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function toggleTag(id: string) {
    setForm((f) => ({
      ...f,
      tagIds: f.tagIds.includes(id)
        ? f.tagIds.filter((t) => t !== id)
        : [...f.tagIds, id],
    }));
  }

  function validate() {
    const errs: Partial<Record<keyof ClientFormData, string>> = {};
    if (!form.name.trim()) errs.name = "O nome é obrigatório";
    if (!form.email.trim()) errs.email = "O email é obrigatório";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      errs.email = "Email inválido";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit() {
    if (validate()) onSubmit(form);
  }

  const isEmpresa = form.company.trim().length > 0;

  return (
    <div className="space-y-6">
      {/* Voltar */}
      <button
        type="button"
        onClick={onCancel}
        className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
      >
        <ChevronLeft className="h-4 w-4" /> Voltar aos clientes
      </button>

      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          {mode === "create" ? "Novo cliente" : "Editar cliente"}
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Preencha os dados do cliente. Deixe a empresa em branco para clientes
          particulares.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-5">
        {/* Empresa */}
        <div>
          <FieldLabel optional>Empresa</FieldLabel>
          <FieldInput
            value={form.company}
            onChange={(e) => set("company", e.target.value)}
            placeholder="Ex: Cervejas de Moçambique"
          />
          {isEmpresa && (
            <p className="mt-1 text-xs text-slate-400">
              O nome da empresa será apresentado como identificador principal do
              cliente.
            </p>
          )}
        </div>

        {/* Nome + Email */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel>
              {isEmpresa ? "Nome do contacto" : "Nome completo"}
            </FieldLabel>
            <FieldInput
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder={
                isEmpresa ? "Ex: Ana Paula Machava" : "Ex: Esperança Nuvunga"
              }
            />
            <FieldError msg={errors.name} />
          </div>
          <div>
            <FieldLabel>Email</FieldLabel>
            <FieldInput
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="geral@empresa.co.mz"
            />
            <FieldError msg={errors.email} />
          </div>
        </div>

        {/* Telefone + NUIT */}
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
            <FieldLabel optional>NUIT</FieldLabel>
            <FieldInput
              value={form.nuit}
              onChange={(e) => set("nuit", e.target.value)}
              placeholder="Ex: 400111222"
            />
          </div>
        </div>

        {/* Tags */}
        <div>
          <FieldLabel optional>Tags</FieldLabel>
          <div className="flex flex-wrap gap-2 mt-1">
            {allTags.map((tag) => {
              const active = form.tagIds.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {tag.name}
                  {active && <X className="h-3 w-3" />}
                </button>
              );
            })}
            {allTags.length === 0 && (
              <p className="text-sm text-slate-400 italic">
                Nenhuma tag disponível. Crie tags nas{" "}
                <a
                  href="/admin/settings"
                  className="text-primary hover:underline"
                >
                  definições
                </a>
                .
              </p>
            )}
          </div>
        </div>

        {/* Notas */}
        <div>
          <FieldLabel optional>Notas</FieldLabel>
          <FieldTextarea
            rows={3}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Observações sobre este cliente…"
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
              ? "Criar cliente"
              : "Guardar alterações"}
        </button>
      </div>
    </div>
  );
}
