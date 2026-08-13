"use client";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  Package,
  Search,
  Trash2,
  Truck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  FieldError,
  FieldInput,
  FieldLabel,
  FieldTextarea,
} from "@/components/ui/form-fields";

// ── Tipos locais ──────────────────────────────────────────────────────────

export type CatalogItemOwnership = "INTERNAL" | "EXTERNAL";
export type CatalogItemType = "SIMPLE" | "BUNDLE";
export type ExternalSubcategory = string;

export interface BundleChild {
  itemId: string;
  itemName: string;
  itemCode?: string | null;
  quantity: number;
}

export interface CatalogSearchItem {
  id: string;
  name: string;
  code: string | null;
  itemType: CatalogItemType;
}

export interface SupplierOption {
  id: string;
  name: string;
}

// ── Types ──────────────────────────────────────────────────────────────────

export interface CatalogFormData {
  code: string;
  name: string;
  description: string;
  ownership: CatalogItemOwnership | "";
  itemType: CatalogItemType;
  externalSubcategory: ExternalSubcategory | "";
  supplierId: string;
  baseCostMzn: string;
  basePriceMzn: string;
  unit: string;
  totalQuantity: string;
  active: boolean;
  bundleChildren: BundleChild[];
}

export const INITIAL_FORM: CatalogFormData = {
  code: "",
  name: "",
  description: "",
  ownership: "",
  itemType: "SIMPLE",
  externalSubcategory: "",
  supplierId: "",
  baseCostMzn: "",
  basePriceMzn: "",
  unit: "",
  totalQuantity: "",
  active: true,
  bundleChildren: [],
};

const fmtMZN = (v: string) =>
  v
    ? new Intl.NumberFormat("pt-MZ", {
        style: "currency",
        currency: "MZN",
        maximumFractionDigits: 0,
      }).format(Number(v))
    : "—";

// ── Helpers ─────────────────────────────────────────────────────────────────

function margin(cost: string, price: string) {
  if (!cost || !price || Number(price) === 0) return null;
  return (((Number(price) - Number(cost)) / Number(price)) * 100).toFixed(1);
}

function MarginBadge({ cost, price }: { cost: string; price: string }) {
  const m = margin(cost, price);
  if (!m) return null;
  const cls =
    Number(m) >= 50
      ? "text-emerald-600"
      : Number(m) >= 35
        ? "text-amber-600"
        : "text-slate-600";
  return <span className={`text-sm font-semibold ${cls}`}>Margem: {m}%</span>;
}

// ── Step indicator ─────────────────────────────────────────────────────────

function StepIndicator({
  steps,
  current,
}: {
  steps: string[];
  current: number;
}) {
  return (
    <div className="flex items-start">
      {steps.map((label, idx) => {
        const done = idx < current;
        const active = idx === current;
        return (
          <div key={label} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-all ${
                  done
                    ? "bg-primary text-white"
                    : active
                      ? "bg-primary text-white shadow-[0_0_0_4px_rgba(32,148,60,0.15)]"
                      : "bg-slate-100 text-slate-400"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </div>
              <span
                className={`text-xs font-medium whitespace-nowrap transition-colors ${active || done ? "text-slate-700" : "text-slate-400"}`}
              >
                {label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div
                className={`h-px flex-1 mx-3 mb-4 transition-colors ${done ? "bg-primary" : "bg-slate-200"}`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Supplier search picker ────────────────────────────────────────────────

function SupplierSearch({
  suppliers,
  value,
  onChange,
}: {
  suppliers: SupplierOption[];
  value: string;
  onChange: (id: string, name: string) => void;
}) {
  const [q, setQ] = useState(
    () => suppliers.find((s) => s.id === value)?.name ?? "",
  );
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQ(suppliers.find((s) => s.id === value)?.name ?? "");
  }, [value, suppliers]);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = q.trim()
    ? suppliers
        .filter((s) => s.name.toLowerCase().includes(q.toLowerCase()))
        .slice(0, 8)
    : suppliers.slice(0, 8);

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
        <input
          type="text"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            if (!e.target.value) onChange("", "");
          }}
          onFocus={() => setOpen(true)}
          placeholder="Pesquisar fornecedor…"
          className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        />
      </div>
      {open && filtered.length > 0 && (
        <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
          {filtered.map((s) => (
            <button
              key={s.id}
              type="button"
              onMouseDown={() => {
                onChange(s.id, s.name);
                setQ(s.name);
                setOpen(false);
              }}
              className={`w-full px-3 py-2.5 text-left text-sm hover:bg-slate-50 transition-colors ${value === s.id ? "bg-primary/5 text-primary font-medium" : "text-slate-700"}`}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}
      {open && q.trim() && filtered.length === 0 && (
        <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg px-3 py-3 text-sm text-slate-400">
          Nenhum fornecedor encontrado.
        </div>
      )}
    </div>
  );
}

// ── Bundle item picker ─────────────────────────────────────────────────────

function BundleItemPicker({
  available,
  onAdd,
}: {
  available: CatalogSearchItem[];
  onAdd: (item: CatalogSearchItem) => void;
}) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = search.trim()
    ? available
        .filter(
          (c) =>
            c.name.toLowerCase().includes(search.toLowerCase()) ||
            c.code?.toLowerCase().includes(search.toLowerCase()),
        )
        .slice(0, 8)
    : [];

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            if (search.trim()) setOpen(true);
          }}
          placeholder="Pesquisar artigo simples por nome ou código…"
          className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
        />
      </div>
      {open && filtered.length > 0 && (
        <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onAdd(item);
                setSearch("");
                setOpen(false);
              }}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 transition-colors"
            >
              {item.code && (
                <span className="shrink-0 font-mono text-xs text-slate-400">
                  {item.code}
                </span>
              )}
              <span className="text-sm text-slate-800">{item.name}</span>
            </button>
          ))}
        </div>
      )}
      {open && search.trim() && filtered.length === 0 && (
        <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg px-4 py-3">
          <p className="text-sm text-slate-400">Nenhum artigo encontrado.</p>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
// MODO CREATE — multi-step
// ══════════════════════════════════════════════════════════════════════════

function CreateForm({
  allCatalogItems,
  allSuppliers,
  subcategoryItems,
  submitting,
  onSubmit,
  onCancel,
}: {
  allCatalogItems: CatalogSearchItem[];
  allSuppliers: SupplierOption[];
  subcategoryItems: string[];
  submitting?: boolean;
  onSubmit: (data: CatalogFormData) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<CatalogFormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<
    Partial<Record<keyof CatalogFormData, string>>
  >({});
  const [step, setStep] = useState(0);

  const isExternal = form.ownership === "EXTERNAL";
  const isInternal = form.ownership === "INTERNAL";
  const isBundle = form.itemType === "BUNDLE";

  const steps = isBundle
    ? ["Origem & Tipo", "Identificação", "Valores", "Composição"]
    : ["Origem & Tipo", "Identificação", "Valores"];

  function set<K extends keyof CatalogFormData>(
    field: K,
    value: CatalogFormData[K],
  ) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function validateStep(): boolean {
    const errs: Partial<Record<keyof CatalogFormData, string>> = {};
    if (step === 0) {
      if (!form.ownership) errs.ownership = "Escolha a origem do artigo";
    }
    if (step === 1) {
      if (!form.name.trim()) errs.name = "O nome é obrigatório";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function next() {
    if (validateStep()) setStep((s) => s + 1);
  }
  function back() {
    setStep((s) => s - 1);
  }

  const simpleItems = allCatalogItems.filter((c) => c.itemType === "SIMPLE");

  function addBundleChild(item: CatalogSearchItem) {
    if (form.bundleChildren.some((c) => c.itemId === item.id)) return;
    setForm((f) => ({
      ...f,
      bundleChildren: [
        ...f.bundleChildren,
        {
          itemId: item.id,
          itemName: item.name,
          itemCode: item.code,
          quantity: 1,
        },
      ],
    }));
  }

  function updateChildQty(itemId: string, qty: number) {
    setForm((f) => ({
      ...f,
      bundleChildren: f.bundleChildren.map((c) =>
        c.itemId === itemId ? { ...c, quantity: qty } : c,
      ),
    }));
  }

  const availableForBundle = simpleItems.filter(
    (c) => !form.bundleChildren.some((bc) => bc.itemId === c.id),
  );

  const isLast = step === steps.length - 1;

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={onCancel}
        className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
      >
        <ChevronLeft className="h-4 w-4" /> Voltar ao catálogo
      </button>

      <div>
        <h1 className="text-xl font-semibold text-slate-900">Novo artigo</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Equipamento próprio, serviço de fornecedor ou pacote.
        </p>
      </div>

      <StepIndicator steps={steps} current={step} />

      {/* ── Step 0: Origem & Tipo ─────────────────────────────────────── */}
      {step === 0 && (
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-slate-700 mb-3">
              De onde vem este artigo?
            </p>
            <div className="grid grid-cols-2 gap-4">
              {(
                [
                  {
                    value: "INTERNAL",
                    icon: <Package className="h-6 w-6" />,
                    label: "Interno",
                    desc: "Equipamento próprio da Greenbush. Tem stock e disponibilidade.",
                  },
                  {
                    value: "EXTERNAL",
                    icon: <Truck className="h-6 w-6" />,
                    label: "Externo",
                    desc: "Serviço ou produto fornecido por um fornecedor externo.",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => set("ownership", opt.value)}
                  className={`flex flex-col items-start gap-3 rounded-2xl border-2 p-5 text-left transition-colors ${
                    form.ownership === opt.value
                      ? "border-primary bg-primary/5"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <div
                    className={
                      form.ownership === opt.value
                        ? "text-primary"
                        : "text-slate-400"
                    }
                  >
                    {opt.icon}
                  </div>
                  <div>
                    <p
                      className={`font-semibold text-sm ${form.ownership === opt.value ? "text-primary" : "text-slate-800"}`}
                    >
                      {opt.label}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                      {opt.desc}
                    </p>
                  </div>
                </button>
              ))}
            </div>
            <FieldError msg={errors.ownership} />
          </div>

          <div>
            <p className="text-sm font-medium text-slate-700 mb-3">
              Qual o tipo de artigo?
            </p>
            <div className="grid grid-cols-2 gap-4">
              {(
                [
                  {
                    value: "SIMPLE",
                    icon: <Package className="h-6 w-6" />,
                    label: "Simples",
                    desc: "Um único item ou serviço. Ex: Moving Head, Tenda 10×10m.",
                  },
                  {
                    value: "BUNDLE",
                    icon: <Layers className="h-6 w-6" />,
                    label: "Bundle",
                    desc: "Pacote que agrupa vários artigos simples. Ex: Pacote Som Gala.",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => set("itemType", opt.value)}
                  className={`flex flex-col items-start gap-3 rounded-2xl border-2 p-5 text-left transition-colors ${
                    form.itemType === opt.value
                      ? "border-primary bg-primary/5"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <div
                    className={
                      form.itemType === opt.value
                        ? "text-primary"
                        : "text-slate-400"
                    }
                  >
                    {opt.icon}
                  </div>
                  <div>
                    <p
                      className={`font-semibold text-sm ${form.itemType === opt.value ? "text-primary" : "text-slate-800"}`}
                    >
                      {opt.label}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                      {opt.desc}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Step 1: Identificação ─────────────────────────────────────── */}
      {step === 1 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel>Nome</FieldLabel>
              <FieldInput
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="Ex: Moving Head Beam 230W"
                autoFocus
              />
              <FieldError msg={errors.name} />
            </div>
            <div>
              <FieldLabel optional>Código</FieldLabel>
              <FieldInput
                value={form.code}
                onChange={(e) => set("code", e.target.value)}
                placeholder="Ex: INT-AV-001"
              />
            </div>
          </div>
          <div>
            <FieldLabel optional>Descrição</FieldLabel>
            <FieldTextarea
              rows={2}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="Especificações técnicas, condições de uso…"
            />
          </div>
          <div>
            <FieldLabel optional>Unidade</FieldLabel>
            <FieldInput
              value={form.unit}
              onChange={(e) => set("unit", e.target.value)}
              placeholder="dia, un, evento, pax…"
            />
          </div>

          {isExternal && (
            <div className="grid grid-cols-2 gap-4 pt-1 border-t border-slate-100">
              <div>
                <FieldLabel optional>Fornecedor</FieldLabel>
                <SupplierSearch
                  suppliers={allSuppliers}
                  value={form.supplierId}
                  onChange={(id) => set("supplierId", id)}
                />
              </div>
              <div>
                <FieldLabel optional>Subcategoria</FieldLabel>
                {subcategoryItems.length > 0 ? (
                  <div className="flex flex-wrap gap-2 mt-1">
                    {subcategoryItems.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() =>
                          set(
                            "externalSubcategory",
                            form.externalSubcategory === s ? "" : s,
                          )
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          form.externalSubcategory === s
                            ? "border-primary bg-primary/5 text-primary"
                            : "border-slate-200 text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                ) : (
                  <FieldInput
                    value={form.externalSubcategory}
                    onChange={(e) => set("externalSubcategory", e.target.value)}
                    placeholder="Ex: Audiovisual, Logística…"
                  />
                )}
              </div>
            </div>
          )}

          {isInternal && (
            <div className="pt-1 border-t border-slate-100">
              <FieldLabel optional>Quantidade em stock</FieldLabel>
              <FieldInput
                type="number"
                min="1"
                value={form.totalQuantity}
                onChange={(e) => set("totalQuantity", e.target.value)}
                placeholder="Ex: 8 (deixe em branco se ilimitado)"
              />
            </div>
          )}
        </div>
      )}

      {/* ── Step 2: Valores ───────────────────────────────────────────── */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-5">
            <p className="text-xs text-slate-400">
              Valores de referência pré-preenchidos na proposta — podem ser
              ajustados lá sem afectar o catálogo.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel optional>Custo(MZN)</FieldLabel>
                <FieldInput
                  type="number"
                  min="0"
                  step="100"
                  value={form.baseCostMzn}
                  onChange={(e) => set("baseCostMzn", e.target.value)}
                  placeholder="0"
                  autoFocus
                />
              </div>
              <div>
                <FieldLabel optional>Preço de venda (MZN)</FieldLabel>
                <FieldInput
                  type="number"
                  min="0"
                  step="100"
                  value={form.basePriceMzn}
                  onChange={(e) => set("basePriceMzn", e.target.value)}
                  placeholder="0"
                />
              </div>
            </div>
            <MarginBadge cost={form.baseCostMzn} price={form.basePriceMzn} />
            <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                role="switch"
                aria-checked={form.active}
                onClick={() => set("active", !form.active)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${form.active ? "bg-primary" : "bg-slate-200"}`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition-transform ${form.active ? "translate-x-4" : "translate-x-0"}`}
                />
              </button>
              <span className="text-sm text-slate-700">
                {form.active ? "Artigo activo no catálogo" : "Artigo inactivo"}
              </span>
            </div>
          </div>
          {(form.baseCostMzn || form.basePriceMzn) && (
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-5">
              <p className="text-xs text-slate-400 uppercase tracking-wide mb-3">
                Resumo financeiro
              </p>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-slate-400">Custo</p>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {fmtMZN(form.baseCostMzn)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Preço</p>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {fmtMZN(form.basePriceMzn)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Margem</p>
                  <MarginBadge
                    cost={form.baseCostMzn}
                    price={form.basePriceMzn}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Step 3: Composição (Bundle) ───────────────────────────────── */}
      {step === 3 && isBundle && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            {form.bundleChildren.length > 0 ? (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Artigo
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400 w-32">
                      Quantidade
                    </th>
                    <th className="px-6 py-3 w-12" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {form.bundleChildren.map((child) => (
                    <tr key={child.itemId}>
                      <td className="px-6 py-3.5">
                        <p className="font-medium text-slate-800">
                          {child.itemName}
                        </p>
                        {child.itemCode && (
                          <p className="text-xs text-slate-400 font-mono">
                            {child.itemCode}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <input
                          type="number"
                          min="1"
                          value={child.quantity}
                          onChange={(e) =>
                            updateChildQty(child.itemId, Number(e.target.value))
                          }
                          className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-right text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              bundleChildren: f.bundleChildren.filter(
                                (c) => c.itemId !== child.itemId,
                              ),
                            }))
                          }
                          className="text-slate-300 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="px-6 py-10 text-center text-sm text-slate-400">
                Adicione artigos simples a este bundle.
              </p>
            )}
          </div>
          <BundleItemPicker
            available={availableForBundle}
            onAdd={addBundleChild}
          />
        </div>
      )}

      {/* Navegação */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={step === 0 ? onCancel : back}
          disabled={submitting}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
        >
          <ChevronLeft className="h-4 w-4" />
          {step === 0 ? "Cancelar" : "Anterior"}
        </button>
        {isLast ? (
          <button
            type="button"
            onClick={() => onSubmit(form)}
            disabled={submitting}
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            <Check className="h-4 w-4" />{" "}
            {submitting ? "A criar…" : "Criar artigo"}
          </button>
        ) : (
          <button
            type="button"
            onClick={next}
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
          >
            Seguinte <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
// MODO EDIT — formulário flat
// ══════════════════════════════════════════════════════════════════════════

function EditForm({
  initialData,
  allCatalogItems,
  allSuppliers,
  subcategoryItems,
  submitting,
  onSubmit,
  onCancel,
}: {
  initialData: Partial<CatalogFormData>;
  allCatalogItems: CatalogSearchItem[];
  allSuppliers: SupplierOption[];
  subcategoryItems: string[];
  submitting?: boolean;
  onSubmit: (data: CatalogFormData) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<CatalogFormData>({
    ...INITIAL_FORM,
    ...initialData,
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof CatalogFormData, string>>
  >({});

  const isExternal = form.ownership === "EXTERNAL";
  const isInternal = form.ownership === "INTERNAL";
  const isBundle = form.itemType === "BUNDLE";

  function set<K extends keyof CatalogFormData>(
    field: K,
    value: CatalogFormData[K],
  ) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  const simpleItems = allCatalogItems.filter((c) => c.itemType === "SIMPLE");

  function addBundleChild(item: CatalogSearchItem) {
    if (form.bundleChildren.some((c) => c.itemId === item.id)) return;
    setForm((f) => ({
      ...f,
      bundleChildren: [
        ...f.bundleChildren,
        {
          itemId: item.id,
          itemName: item.name,
          itemCode: item.code,
          quantity: 1,
        },
      ],
    }));
  }

  function validate() {
    const errs: Partial<Record<keyof CatalogFormData, string>> = {};
    if (!form.name.trim()) errs.name = "O nome é obrigatório";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  const availableForBundle = simpleItems.filter(
    (c) => !form.bundleChildren.some((bc) => bc.itemId === c.id),
  );

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onCancel}
        className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
      >
        <ChevronLeft className="h-4 w-4" /> Voltar ao artigo
      </button>

      <div>
        <h1 className="text-xl font-semibold text-slate-900">Editar artigo</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Actualize os dados do artigo no catálogo.
        </p>
      </div>

      {/* Identificação */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-5">
        <h2 className="text-sm font-semibold text-slate-700">Identificação</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel>Nome</FieldLabel>
            <FieldInput
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
            />
            <FieldError msg={errors.name} />
          </div>
          <div>
            <FieldLabel optional>Código</FieldLabel>
            <FieldInput
              value={form.code}
              onChange={(e) => set("code", e.target.value)}
            />
          </div>
        </div>
        <div>
          <FieldLabel optional>Descrição</FieldLabel>
          <FieldTextarea
            rows={2}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </div>
        <div>
          <FieldLabel optional>Unidade</FieldLabel>
          <FieldInput
            value={form.unit}
            onChange={(e) => set("unit", e.target.value)}
          />
        </div>
        {isExternal && (
          <div className="grid grid-cols-2 gap-4 pt-1 border-t border-slate-100">
            <div>
              <FieldLabel optional>Fornecedor</FieldLabel>
              <SupplierSearch
                suppliers={allSuppliers}
                value={form.supplierId}
                onChange={(id) => set("supplierId", id)}
              />
            </div>
            <div>
              <FieldLabel optional>Subcategoria</FieldLabel>
              {subcategoryItems.length > 0 ? (
                <div className="flex flex-wrap gap-2 mt-1">
                  {subcategoryItems.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        set(
                          "externalSubcategory",
                          form.externalSubcategory === s ? "" : s,
                        )
                      }
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        form.externalSubcategory === s
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-slate-200 text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              ) : (
                <FieldInput
                  value={form.externalSubcategory}
                  onChange={(e) => set("externalSubcategory", e.target.value)}
                  placeholder="Ex: Audiovisual, Logística…"
                />
              )}
            </div>
          </div>
        )}
        {isInternal && (
          <div className="pt-1 border-t border-slate-100">
            <FieldLabel optional>Quantidade em stock</FieldLabel>
            <FieldInput
              type="number"
              min="1"
              value={form.totalQuantity}
              onChange={(e) => set("totalQuantity", e.target.value)}
            />
          </div>
        )}
      </div>

      {/* Valores */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-5">
        <h2 className="text-sm font-semibold text-slate-700">
          Valores de referência
        </h2>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <FieldLabel optional>Custo (MZN)</FieldLabel>
            <FieldInput
              type="number"
              min="0"
              step="100"
              value={form.baseCostMzn}
              onChange={(e) => set("baseCostMzn", e.target.value)}
            />
          </div>
          <div>
            <FieldLabel optional>Preço de venda (MZN)</FieldLabel>
            <FieldInput
              type="number"
              min="0"
              step="100"
              value={form.basePriceMzn}
              onChange={(e) => set("basePriceMzn", e.target.value)}
            />
          </div>
          <div className="flex items-end pb-0.5">
            <MarginBadge cost={form.baseCostMzn} price={form.basePriceMzn} />
          </div>
        </div>
        <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
          <button
            type="button"
            role="switch"
            aria-checked={form.active}
            onClick={() => set("active", !form.active)}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${form.active ? "bg-primary" : "bg-slate-200"}`}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition-transform ${form.active ? "translate-x-4" : "translate-x-0"}`}
            />
          </button>
          <span className="text-sm text-slate-700">
            {form.active ? "Activo no catálogo" : "Inactivo"}
          </span>
        </div>
      </div>

      {/* Bundle */}
      {isBundle && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-700">
            Composição do pacote
          </h2>
          {form.bundleChildren.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="pb-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Artigo
                  </th>
                  <th className="pb-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-400 w-28">
                    Qtd.
                  </th>
                  <th className="pb-2 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {form.bundleChildren.map((child) => (
                  <tr key={child.itemId}>
                    <td className="py-2.5 font-medium text-slate-800">
                      {child.itemName}
                    </td>
                    <td className="py-2.5 text-right">
                      <input
                        type="number"
                        min="1"
                        value={child.quantity}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            bundleChildren: f.bundleChildren.map((c) =>
                              c.itemId === child.itemId
                                ? { ...c, quantity: Number(e.target.value) }
                                : c,
                            ),
                          }))
                        }
                        className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-right text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </td>
                    <td className="py-2.5 pl-3">
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            bundleChildren: f.bundleChildren.filter(
                              (c) => c.itemId !== child.itemId,
                            ),
                          }))
                        }
                        className="text-slate-300 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <BundleItemPicker
            available={availableForBundle}
            onAdd={addBundleChild}
          />
        </div>
      )}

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
          {submitting ? "A guardar…" : "Guardar alterações"}
        </button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
// Export
// ══════════════════════════════════════════════════════════════════════════

interface Props {
  mode: "create" | "edit";
  initialData?: Partial<CatalogFormData>;
  allCatalogItems: CatalogSearchItem[];
  allSuppliers: SupplierOption[];
  subcategoryItems?: string[];
  submitting?: boolean;
  onSubmit: (data: CatalogFormData) => void;
  onCancel: () => void;
}

export function CatalogForm({
  mode,
  initialData,
  allCatalogItems,
  allSuppliers,
  subcategoryItems = [],
  submitting,
  onSubmit,
  onCancel,
}: Props) {
  if (mode === "create")
    return (
      <CreateForm
        allCatalogItems={allCatalogItems}
        allSuppliers={allSuppliers}
        subcategoryItems={subcategoryItems}
        submitting={submitting}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />
    );
  return (
    <EditForm
      initialData={initialData ?? {}}
      allCatalogItems={allCatalogItems}
      allSuppliers={allSuppliers}
      subcategoryItems={subcategoryItems}
      submitting={submitting}
      onSubmit={onSubmit}
      onCancel={onCancel}
    />
  );
}
