"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
} from "@dnd-kit/sortable";
import {
  AlertCircle,
  ArrowUpRight,
  Banknote,
  GripVertical,
  Loader2,
  RotateCcw,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { KpiCard, Skeleton } from "@/components/ui/kpi-card";
import { SortableWidget, WidgetGhost } from "@/components/ui/sortable-widget";
import { type FinanceDashboard, getFinanceDashboard } from "@/lib/finance-api";

// ── Widget registry ───────────────────────────────────────────────────────────

type WidgetId =
  | "kpi-cards"
  | "trend-chart"
  | "status-chart"
  | "recent-payments"
  | "debt-projects";

const WIDGET_SIZES: Record<WidgetId, "full" | "half"> = {
  "kpi-cards": "full",
  "trend-chart": "half",
  "status-chart": "half",
  "recent-payments": "half",
  "debt-projects": "half",
};

const WIDGET_LABELS: Record<WidgetId, string> = {
  "kpi-cards": "KPIs",
  "trend-chart": "Entradas mensais",
  "status-chart": "Estado de pagamento",
  "recent-payments": "Últimos pagamentos",
  "debt-projects": "Projectos em dívida",
};

const DEFAULT_ORDER: WidgetId[] = [
  "kpi-cards",
  "trend-chart",
  "status-chart",
  "recent-payments",
  "debt-projects",
];

const LS_KEY = "finance-widget-order-v1";

// ── Formatação ────────────────────────────────────────────────────────────────

function fmtMzn(v: number) {
  return new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    minimumFractionDigits: 0,
  }).format(v);
}

function fmtMznShort(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}k`;
  return String(Math.round(v));
}

function fmtDate(iso: string) {
  return new Date(iso)
    .toLocaleDateString("pt-MZ", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(".", "");
}

// ── Pie label ─────────────────────────────────────────────────────────────────

const RADIAN = Math.PI / 180;
function PieLabel({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  percent,
}: {
  cx?: number;
  cy?: number;
  midAngle?: number;
  innerRadius?: number;
  outerRadius?: number;
  percent?: number;
}) {
  if (
    !cx ||
    !cy ||
    midAngle == null ||
    !innerRadius ||
    !outerRadius ||
    !percent ||
    percent < 0.08
  )
    return null;
  const r = innerRadius + (outerRadius - innerRadius) * 0.55;
  const x = cx + r * Math.cos(-midAngle * RADIAN);
  const y = cy + r * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      style={{ fontSize: 12, fontWeight: 600 }}
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

const STATUS_COLORS = ["#22c55e", "#f59e0b", "#ef4444"];

// ── Página ─────────────────────────────────────────────────────────────────────

export default function FinancePage() {
  const router = useRouter();

  const [data, setData] = useState<FinanceDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [widgetOrder, setWidgetOrder] = useState<WidgetId[]>(DEFAULT_ORDER);
  const [isDragMode, setIsDragMode] = useState(false);
  const [activeId, setActiveId] = useState<WidgetId | null>(null);

  // Restore order from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LS_KEY);
      if (saved) {
        const parsed: string[] = JSON.parse(saved);
        const valid = parsed.filter((id): id is WidgetId => id in WIDGET_SIZES);
        const missing = DEFAULT_ORDER.filter((id) => !valid.includes(id));
        setWidgetOrder([...valid, ...missing]);
      }
    } catch {}
  }, []);

  useEffect(() => {
    getFinanceDashboard()
      .then(setData)
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Erro ao carregar dados."),
      )
      .finally(() => setLoading(false));
  }, []);

  // DnD
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  function handleDragStart(e: DragStartEvent) {
    setActiveId(e.active.id as WidgetId);
  }

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    setActiveId(null);
    if (!over || active.id === over.id) return;
    const newOrder = arrayMove(
      widgetOrder,
      widgetOrder.indexOf(active.id as WidgetId),
      widgetOrder.indexOf(over.id as WidgetId),
    );
    setWidgetOrder(newOrder);
    localStorage.setItem(LS_KEY, JSON.stringify(newOrder));
  }

  function resetOrder() {
    setWidgetOrder(DEFAULT_ORDER);
    localStorage.removeItem(LS_KEY);
  }

  // Derived data
  const kpis = data?.kpis;
  const collectionRate =
    kpis && kpis.totalRevenueMzn > 0
      ? Math.round((kpis.totalPaidMzn / kpis.totalRevenueMzn) * 100)
      : 0;

  const pieData = [
    { name: "Pago", value: data?.projectFinancialStatus.fullyPaid ?? 0 },
    { name: "Parcial", value: data?.projectFinancialStatus.partiallyPaid ?? 0 },
    { name: "Por pagar", value: data?.projectFinancialStatus.unpaid ?? 0 },
  ].filter((d) => d.value > 0);

  // ── Widget render map ──────────────────────────────────────────────────────

  const widgetMap: Record<WidgetId, React.ReactNode> = {
    "kpi-cards": (
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Receita total"
          value={kpis ? fmtMzn(kpis.totalRevenueMzn) : "—"}
          icon={<Banknote className="h-4 w-4" />}
          accent="bg-blue-50 text-blue-600"
          sub="Soma de todos os projectos"
          loading={loading}
        />
        <KpiCard
          label="Valor recebido"
          value={kpis ? fmtMzn(kpis.totalPaidMzn) : "—"}
          icon={<TrendingUp className="h-4 w-4" />}
          accent="bg-emerald-50 text-emerald-600"
          sub={`${collectionRate}% da receita total`}
          loading={loading}
        />
        <KpiCard
          label="Valor em dívida"
          value={kpis ? fmtMzn(kpis.totalReceivableMzn) : "—"}
          icon={<Wallet className="h-4 w-4" />}
          accent="bg-amber-50 text-amber-600"
          sub="A receber de clientes"
          loading={loading}
        />
        {/* KPI despesas fornecedores removido — pagamentos de fornecedor não são registados no sistema */}
      </div>
    ),

    "trend-chart": (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
        <p className="text-sm font-semibold text-slate-800 mb-1">
          Entradas mensais
        </p>
        <p className="text-xs text-slate-400 mb-4">
          Últimos 12 meses (MZN recebido)
        </p>
        {loading ? (
          <Skeleton className="h-56 w-full" />
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart
              data={data?.monthlyTrend ?? []}
              margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="gReceived" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={fmtMznShort}
              />
              <Tooltip
                formatter={(v, name) => [
                  fmtMzn(Number(v)),
                  name === "receivedMzn" ? "Recebido" : "Despesas",
                ]}
                labelStyle={{ fontSize: 12 }}
                contentStyle={{
                  borderRadius: 10,
                  border: "1px solid #e2e8f0",
                  fontSize: 12,
                }}
              />
              <Area
                type="monotone"
                dataKey="receivedMzn"
                stroke="#22c55e"
                strokeWidth={2}
                fill="url(#gReceived)"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    ),

    "status-chart": (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
        <p className="text-sm font-semibold text-slate-800 mb-4">
          Projectos por estado de pagamento
        </p>
        {pieData.length === 0 ? (
          <div className="flex items-center justify-center h-[240px] text-slate-400 text-sm">
            Sem dados
          </div>
        ) : (
          <>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  labelLine={false}
                  label={PieLabel}
                >
                  {pieData.map((_, i) => (
                    <Cell
                      key={i}
                      fill={STATUS_COLORS[i % STATUS_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => [`${v} projectos`]}
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #e2e8f0",
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-3 space-y-1.5">
              {pieData.map((d, i) => (
                <div
                  key={d.name}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ background: STATUS_COLORS[i] }}
                    />
                    <span className="text-slate-600">{d.name}</span>
                  </div>
                  <span className="font-medium text-slate-800">{d.value}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    ),

    "recent-payments": (
      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <p className="text-sm font-semibold text-slate-800">
            Últimos pagamentos recebidos
          </p>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !data?.recentPayments.length ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">
            Nenhum pagamento registado.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Projecto
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Data
                </th>
                <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Valor
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {data.recentPayments.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => router.push(`/admin/projects/${p.projectId}`)}
                  className="hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-800 leading-snug truncate max-w-[160px]">
                      {p.projectName}
                    </p>
                    <p className="text-xs text-slate-400 font-mono">
                      {p.projectCode}
                    </p>
                  </td>
                  <td className="px-5 py-3 text-slate-500 whitespace-nowrap">
                    {fmtDate(p.paidAt)}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold text-emerald-600 whitespace-nowrap">
                    {fmtMzn(p.amountMzn)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    ),

    "debt-projects": (
      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-amber-500" />
          <p className="text-sm font-semibold text-slate-800">
            Projectos com valor em dívida
          </p>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !data?.topDebtProjects.length ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">
            Nenhum projecto em dívida.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Projecto
                </th>
                <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Total
                </th>
                <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Em dívida
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {data.topDebtProjects.map((p) => {
                const pct =
                  p.totalValueMzn > 0
                    ? Math.round((p.paidAmountMzn / p.totalValueMzn) * 100)
                    : 0;
                return (
                  <tr
                    key={p.id}
                    onClick={() => router.push(`/admin/projects/${p.id}`)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-800 leading-snug truncate max-w-[160px]">
                        {p.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {p.clientName ?? "—"}
                      </p>
                      <div className="mt-1.5 h-1 w-full rounded-full bg-slate-100">
                        <div
                          className="h-1 rounded-full bg-emerald-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right text-slate-600 whitespace-nowrap">
                      {fmtMzn(p.totalValueMzn)}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-amber-600 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                        {fmtMzn(p.receivableMzn)}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    ),
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3 text-slate-400">
        <AlertCircle className="h-8 w-8 text-red-400" />
        <p className="text-sm text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-end gap-2">
        {isDragMode && (
          <button
            type="button"
            onClick={resetOrder}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Repor ordem
          </button>
        )}
        <button
          type="button"
          onClick={() => setIsDragMode((v) => !v)}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
            isDragMode
              ? "bg-primary text-white hover:bg-primary/90"
              : "border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
          }`}
        >
          <GripVertical className="h-3.5 w-3.5" />
          {isDragMode ? "Concluir" : "Personalizar layout"}
        </button>
      </div>

      {/* Grid + DnD */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={widgetOrder} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-2 gap-4">
            {widgetOrder.map((id) => (
              <SortableWidget
                key={id}
                id={id}
                label={WIDGET_LABELS[id]}
                size={WIDGET_SIZES[id]}
                isDragMode={isDragMode}
              >
                {widgetMap[id]}
              </SortableWidget>
            ))}
          </div>
        </SortableContext>

        <DragOverlay dropAnimation={{ duration: 200, easing: "ease" }}>
          {activeId ? (
            <div
              style={{
                gridColumn:
                  WIDGET_SIZES[activeId] === "full" ? "span 2" : undefined,
              }}
            >
              <WidgetGhost label={WIDGET_LABELS[activeId]} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
