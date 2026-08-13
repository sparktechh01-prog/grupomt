"use client";

import {
  Building2,
  FileText,
  Plus,
  Save,
  Sliders,
  Tag as TagIcon,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  createSettingItem,
  createTag,
  deleteSettingItem,
  deleteTag,
  getCompanySettings,
  listSettingItems,
  listTags,
  type SettingCategory,
  type SettingListItem,
  updateCompanySettings,
} from "@/lib/settings-api";
import type { Tag } from "@/lib/types";

// ── Utilities ──────────────────────────────────────────────────────────────

function SectionHeader({
  icon: Icon,
  label,
  description,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  description: string;
  accent: string;
}) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div
        className={`h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 ${accent}`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="pt-0.5">
        <h2 className="text-base font-semibold text-slate-900">{label}</h2>
        <p className="text-sm text-slate-400 mt-0.5">{description}</p>
      </div>
    </div>
  );
}

function FieldLabel({
  children,
  hint,
}: {
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-1.5">
      <label className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
        {children}
      </label>
      {hint && (
        <p className="mt-0.5 text-xs text-slate-400 leading-snug">{hint}</p>
      )}
    </div>
  );
}

function Field({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col">{children}</div>;
}

const inputCls =
  "h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-colors";

// ── Configurações gerais ───────────────────────────────────────────────────

function CompanySettingsCard() {
  const [threshold, setThreshold] = useState("");
  const [mealCost, setMealCost] = useState("");
  const [transCost, setTransCost] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getCompanySettings()
      .then((s) => {
        setThreshold(String(s.lowConversionThreshold));
        setMealCost(String(Number(s.preproductionMealCostPerDayMzn)));
        setTransCost(String(Number(s.preproductionTransportCostPerDayMzn)));
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await updateCompanySettings({
        lowConversionThreshold: parseInt(threshold, 10) || 0,
        preproductionMealCostPerDayMzn: parseFloat(mealCost) || 0,
        preproductionTransportCostPerDayMzn: parseFloat(transCost) || 0,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao guardar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-10 rounded-xl bg-slate-100 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-3">
            <Field>
              <FieldLabel hint="Leads abertas há mais destes dias são sinalizadas.">
                Limiar de conversão (dias)
              </FieldLabel>
              <input
                type="number"
                min={0}
                step={1}
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field>
              <FieldLabel hint="Custo automático por dia em refeições durante pré-produção.">
                Custo refeição / dia (MZN)
              </FieldLabel>
              <input
                type="number"
                min={0}
                step={0.01}
                value={mealCost}
                onChange={(e) => setMealCost(e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field>
              <FieldLabel hint="Custo automático por dia em transporte durante pré-produção.">
                Custo transporte / dia (MZN)
              </FieldLabel>
              <input
                type="number"
                min={0}
                step={0.01}
                value={transCost}
                onChange={(e) => setTransCost(e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-40 transition-colors"
            >
              <Save className="h-4 w-4" />
              {saving ? "A guardar…" : "Guardar alterações"}
            </button>
            {saved && (
              <span className="text-sm text-emerald-600 font-medium">
                Guardado com sucesso.
              </span>
            )}
          </div>
        </form>
      )}
    </div>
  );
}

// ── Tags ──────────────────────────────────────────────────────────────────

function TagsCard() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listTags()
      .then(setTags)
      .finally(() => setLoading(false));
  }, []);

  async function add() {
    const name = draft.trim();
    if (!name) return;
    setSaving(true);
    try {
      const tag = await createTag(name);
      setTags((prev) => [...prev, tag]);
      setDraft("");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    await deleteTag(id);
    setTags((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4">
      <div>
        <p className="text-sm font-semibold text-slate-800">Tags de cliente</p>
        <p className="text-xs text-slate-400 mt-0.5">
          Etiquetas para classificar clientes. Propagam-se do projecto para o
          cliente.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 min-h-8">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-7 w-20 rounded-lg bg-slate-100 animate-pulse"
            />
          ))
        ) : tags.length === 0 ? (
          <span className="text-sm text-slate-300 italic">
            Nenhuma tag adicionada.
          </span>
        ) : (
          tags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary/8 border border-primary/15 px-3 py-1.5 text-xs font-medium text-primary"
            >
              {tag.name}
              <button
                type="button"
                onClick={() => remove(tag.id)}
                className="text-primary/40 hover:text-red-400 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </span>
          ))
        )}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="Ex: VIP, Recorrente, Parceiro…"
          className={inputCls}
        />
        <button
          type="button"
          onClick={add}
          disabled={!draft.trim() || saving}
          className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-40 transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" /> Adicionar
        </button>
      </div>
    </div>
  );
}

// ── PillListCard ───────────────────────────────────────────────────────────

function PillListCard({
  category,
  title,
  description,
  placeholder,
  showRequiredToggle,
}: {
  category: SettingCategory;
  title: string;
  description: string;
  placeholder: string;
  showRequiredToggle?: boolean;
}) {
  const [items, setItems] = useState<SettingListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [draftRequired, setDraftRequired] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listSettingItems(category)
      .then(setItems)
      .finally(() => setLoading(false));
  }, [category]);

  async function add() {
    const label = draft.trim();
    if (!label) return;
    setSaving(true);
    setError(null);
    try {
      const item = await createSettingItem(
        category,
        label,
        showRequiredToggle ? draftRequired : undefined,
      );
      setItems((prev) => [...prev, item]);
      setDraft("");
      setDraftRequired(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao adicionar.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    try {
      await deleteSettingItem(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao remover.");
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4">
      <div>
        <p className="text-sm font-semibold text-slate-800">{title}</p>
        <p className="text-xs text-slate-400 mt-0.5">{description}</p>
      </div>

      <div className="flex flex-wrap gap-2 min-h-8">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-7 w-24 rounded-lg bg-slate-100 animate-pulse"
            />
          ))
        ) : items.length === 0 ? (
          <span className="text-sm text-slate-300 italic">
            Nenhum item adicionado.
          </span>
        ) : (
          items.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary/8 border border-primary/15 px-3 py-1.5 text-xs font-medium text-primary"
            >
              {item.label}
              {showRequiredToggle && item.required && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                  obrigatório
                </span>
              )}
              <button
                type="button"
                onClick={() => remove(item.id)}
                className="text-slate-300 hover:text-red-400 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </span>
          ))
        )}
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex gap-2 items-center">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder={placeholder}
          className={inputCls}
        />
        {showRequiredToggle && (
          <label className="flex items-center gap-1.5 text-xs text-slate-500 whitespace-nowrap px-2">
            <input
              type="checkbox"
              checked={draftRequired}
              onChange={(e) => setDraftRequired(e.target.checked)}
              className="accent-primary"
            />
            Obrigatório
          </label>
        )}
        <button
          type="button"
          onClick={add}
          disabled={!draft.trim() || saving}
          className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-40 transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" /> Adicionar
        </button>
      </div>
    </div>
  );
}

// ── Condicionantes ─────────────────────────────────────────────────────────

function ConditionsCard() {
  const [items, setItems] = useState<SettingListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listSettingItems("DEFAULT_CONDITION")
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  async function add() {
    const label = draft.trim();
    if (!label) return;
    setSaving(true);
    setError(null);
    try {
      const item = await createSettingItem("DEFAULT_CONDITION", label);
      setItems((prev) => [...prev, item]);
      setDraft("");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao adicionar.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    try {
      await deleteSettingItem(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao remover.");
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4">
      <div>
        <p className="text-sm font-semibold text-slate-800">
          Condicionantes padrão
        </p>
        <p className="text-xs text-slate-400 mt-0.5">
          Condicionantes pré-definidas para propostas e contratos. Editáveis por
          proposta.
        </p>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-12 rounded-xl bg-slate-100 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <ol className="space-y-2">
          {items.map((c, idx) => (
            <li
              key={c.id}
              className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 group"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-500">
                {idx + 1}
              </span>
              <span className="flex-1 text-sm text-slate-700 leading-snug">
                {c.label}
              </span>
              <button
                type="button"
                onClick={() => remove(c.id)}
                className="mt-0.5 shrink-0 text-slate-200 group-hover:text-slate-300 hover:!text-red-400 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
          {items.length === 0 && (
            <p className="text-sm text-slate-300 italic">
              Nenhuma condicionante definida.
            </p>
          )}
        </ol>
      )}

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="space-y-2">
        <div className="flex gap-2 items-end">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                add();
              }
            }}
            placeholder="Ex: Pagamento de 50% no acto de assinatura do contrato."
            rows={2}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-colors"
          />
          <button
            type="button"
            onClick={add}
            disabled={!draft.trim() || saving}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" /> Adicionar
          </button>
        </div>
        <p className="text-xs text-slate-400">
          Enter para adicionar · Shift+Enter para nova linha.
        </p>
      </div>
    </div>
  );
}

// ── Página ─────────────────────────────────────────────────────────────────

type Tab = "geral" | "pipeline" | "fornecedores" | "documentos";

const TABS: { id: Tab; label: string }[] = [
  { id: "geral", label: "Geral" },
  { id: "pipeline", label: "Pipeline & Vendas" },
  { id: "fornecedores", label: "Fornecedores" },
  { id: "documentos", label: "Documentos" },
];

export default function AdminSettingsPage() {
  const [tab, setTab] = useState<Tab>("geral");

  return (
    <div className="space-y-6 pb-16">
      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.id
                ? "border-primary text-primary"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Conteúdo */}
      {tab === "geral" && (
        <div className="space-y-5">
          <SectionHeader
            icon={Sliders}
            label="Parâmetros operacionais"
            description="Valores globais usados nos cálculos automáticos da plataforma."
            accent="bg-blue-50 text-blue-600"
          />
          <CompanySettingsCard />
        </div>
      )}

      {tab === "pipeline" && (
        <div className="space-y-5">
          <SectionHeader
            icon={TagIcon}
            label="Pipeline & Vendas"
            description="Etiquetas, origens e tipos de evento usados ao criar pedidos e gerir clientes."
            accent="bg-violet-50 text-violet-600"
          />
          <div className="space-y-4">
            <TagsCard />
            <PillListCard
              category="ORDER_CATEGORY"
              title="Categorias de pedido"
              description="Categorias disponíveis ao criar um pedido, proposta ou projecto (ex: Evento, Branding)."
              placeholder="Ex: Evento, Branding, Digital…"
            />
            <PillListCard
              category="ORDER_REQUIREMENT_ITEM"
              title="Itens de requisitos específicos"
              description="Itens seleccionáveis por checklist no campo 'Requisitos específicos' do pedido."
              placeholder="Ex: Tradução simultânea, Transmissão ao vivo…"
            />
            <PillListCard
              category="TECHNICAL_REQUIREMENT_ITEM"
              title="Itens de requisitos técnicos"
              description="Checklist técnica usada na secção técnica das propostas."
              placeholder="Ex: Gerador de emergência, Palco coberto…"
            />
            <PillListCard
              category="REJECTION_REASON"
              title="Motivos de recusa"
              description="Checklist apresentada ao reverter/recusar uma proposta."
              placeholder="Ex: Preço acima do orçamento, Prazo incompatível…"
            />
            <PillListCard
              category="EVENT_TYPE"
              title="Tipos de evento"
              description="Opções no campo 'Tipo de evento' ao criar um pedido."
              placeholder="Ex: Formatura, Feira comercial…"
            />
            <PillListCard
              category="LEAD_SOURCE"
              title="Origens de pedido"
              description="Canais de captação disponíveis no campo 'Origem do pedido'."
              placeholder="Ex: Feira, Parceiro, LinkedIn…"
            />
          </div>
        </div>
      )}

      {tab === "fornecedores" && (
        <div className="space-y-5">
          <SectionHeader
            icon={Building2}
            label="Fornecedores"
            description="Categorias disponíveis para classificar os fornecedores da plataforma."
            accent="bg-amber-50 text-amber-600"
          />
          <PillListCard
            category="SUPPLIER_SUBCATEGORY"
            title="Subcategorias de fornecedor"
            description="Categorias usadas para classificar e filtrar os fornecedores."
            placeholder="Ex: Segurança, Catering VIP…"
          />
        </div>
      )}

      {tab === "documentos" && (
        <div className="space-y-5">
          <SectionHeader
            icon={FileText}
            label="Documentos"
            description="Texto padrão incluído automaticamente em propostas e contratos."
            accent="bg-emerald-50 text-emerald-600"
          />
          <ConditionsCard />
          <PillListCard
            category="DOCUMENT_CATEGORY"
            title="Categorias de documentos do projecto"
            description="Categorias disponíveis ao anexar documentos num projecto. Marcadas como obrigatórias geram um lembrete no projecto quando em falta."
            placeholder="Ex: Contrato, Licença, Seguro…"
            showRequiredToggle
          />
        </div>
      )}
    </div>
  );
}
