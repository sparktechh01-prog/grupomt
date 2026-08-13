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
  CalendarDays,
  ClipboardList,
  ExternalLink,
  FileText,
  FolderOpen,
  GripVertical,
  RotateCcw,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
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
import { type DashboardData, getDashboardData } from "@/lib/analytics-api";
import { authClient } from "@/lib/auth-client";
import { listProjects, type ProjectListItem } from "@/lib/projects-api";
import { getMyPermissions, type PermissionSection } from "@/lib/users-api";

// ── Widget registry ───────────────────────────────────────────────────────────

type WidgetId =
  | "kpi-cards"
  | "revenue-chart"
  | "leads-chart"
  | "projects-chart"
  | "upcoming-events"
  | "recent-leads";

const WIDGET_SIZES: Record<WidgetId, "full" | "half"> = {
  "kpi-cards": "full",
  "revenue-chart": "full",
  "leads-chart": "half",
  "projects-chart": "half",
  "upcoming-events": "half",
  "recent-leads": "half",
};

const WIDGET_LABELS: Record<WidgetId, string> = {
  "kpi-cards": "KPIs",
  "revenue-chart": "Receita",
  "leads-chart": "Pedidos por estado",
  "projects-chart": "Projectos por estado",
  "upcoming-events": "Próximos eventos",
  "recent-leads": "Pedidos recentes",
};

const DEFAULT_ORDER: WidgetId[] = [
  "kpi-cards",
  "revenue-chart",
  "leads-chart",
  "projects-chart",
  "upcoming-events",
  "recent-leads",
];

const LS_KEY = "dashboard-widget-order-v1";

// Secção de níveis de acesso associada a cada widget (null = sempre visível).
const WIDGET_SECTION: Partial<Record<WidgetId, PermissionSection>> = {
  "revenue-chart": "FINANCE_DASHBOARD",
  "leads-chart": "LEADS",
  "projects-chart": "PROJECTS",
  "upcoming-events": "PROJECTS",
  "recent-leads": "LEADS",
};

// ── Colours ───────────────────────────────────────────────────────────────────

const LEAD_COLORS: Record<string, string> = {
  NEW: "#8b5cf6",
  QUALIFYING: "#3b82f6",
  NEGOTIATION: "#f59e0b",
  CONVERTED: "#16a34a",
  LOST: "#f43f5e",
  CANCELLED: "#94a3b8",
};
const LEAD_LABELS: Record<string, string> = {
  NEW: "Novo",
  QUALIFYING: "Qualificação",
  NEGOTIATION: "Negociação",
  CONVERTED: "Convertido",
  LOST: "Perdido",
  CANCELLED: "Cancelado",
};
const PRIORITY_COLORS: Record<string, string> = {
  LOW: "#16a34a",
  MEDIUM: "#f59e0b",
  HIGH: "#f97316",
  URGENT: "#f43f5e",
};
const PRIORITY_LABELS: Record<string, string> = {
  LOW: "Baixa",
  MEDIUM: "Média",
  HIGH: "Alta",
  URGENT: "Urgente",
};
const LIFECYCLE_COLORS: Record<string, string> = {
  PLANNED: "#94a3b8",
  CONFIRMED: "#d97706",
  IN_PROGRESS: "#3b82f6",
  COMPLETED: "#16a34a",
  CANCELLED: "#f43f5e",
};
const LIFECYCLE_LABELS: Record<string, string> = {
  PLANNED: "Planeado",
  CONFIRMED: "Confirmado",
  IN_PROGRESS: "Em execução",
  COMPLETED: "Concluído",
  CANCELLED: "Cancelado",
};

// ── Formatters ────────────────────────────────────────────────────────────────

function fmtMzn(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}k`;
  return String(Math.round(v));
}
function fmtMznFull(v: number) {
  return new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    minimumFractionDigits: 0,
  }).format(v);
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-MZ", {
    day: "2-digit",
    month: "short",
  });
}

// ── Tooltips ──────────────────────────────────────────────────────────────────

function RevenueTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-lg text-xs space-y-1">
      <p className="font-semibold text-slate-700 mb-1">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full shrink-0"
            style={{ backgroundColor: p.color }}
          />
          <span className="text-slate-500">{p.name}</span>
          <span className="font-semibold text-slate-800 ml-auto pl-4">
            {fmtMznFull(p.value)}
          </span>
        </div>
      ))}
    </div>
  );
}
function CountTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-lg text-xs space-y-1">
      <p className="font-semibold text-slate-700 mb-1">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full shrink-0"
            style={{ backgroundColor: p.color }}
          />
          <span className="text-slate-500">{p.name}</span>
          <span className="font-semibold text-slate-800 ml-auto pl-4">
            {p.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Donut label ───────────────────────────────────────────────────────────────

const RADIAN = Math.PI / 180;
function DonutLabel({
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
    percent < 0.06
  )
    return null;
  const r = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + r * Math.cos(-midAngle * RADIAN);
  const y = cy + r * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={11}
      fontWeight={600}
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [upcomingProjects, setUpcomingProjects] = useState<ProjectListItem[]>(
    [],
  );
  const [loading, setLoading] = useState(true);

  const [widgetOrder, setWidgetOrder] = useState<WidgetId[]>(DEFAULT_ORDER);
  const [isDragMode, setIsDragMode] = useState(false);
  const [activeId, setActiveId] = useState<WidgetId | null>(null);

  // Permissões — os cartões/widgets de um módulo só aparecem se o utilizador
  // tiver acesso a essa secção em /admin/access (null = SUPER_ADMIN, vê tudo).
  const { data: session } = authClient.useSession();
  const userRole = (session?.user as { role?: string } | undefined)?.role;
  const userId = session?.user?.id;
  const [allowedSections, setAllowedSections] =
    useState<Set<PermissionSection> | null>(null);

  useEffect(() => {
    if (!userId) return;
    if (userRole === "SUPER_ADMIN" || userRole === "DIRECTOR") {
      setAllowedSections(null);
      return;
    }
    getMyPermissions()
      .then((perms) => setAllowedSections(new Set(perms.map((p) => p.section))))
      .catch(() => setAllowedSections(new Set()));
  }, [userId, userRole]);

  function hasSection(section: PermissionSection) {
    return allowedSections === null || allowedSections.has(section);
  }

  // Load order from localStorage (client only)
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

  // Data fetch — cada chamada é isolada: um utilizador sem permissão para um
  // dado módulo recebe 403 nesse endpoint, mas isso não pode impedir o resto
  // da dashboard de carregar (o widget em causa fica simplesmente sem dados,
  // e é escondido de qualquer forma pelo filtro de secções abaixo).
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    Promise.all([
      getDashboardData().catch(() => null),
      listProjects({ limit: 100 }).catch(() => null),
    ])
      .then(([dash, proj]) => {
        if (dash) setData(dash);
        const upcoming = (proj?.data ?? [])
          .filter(
            (p) =>
              p.eventStartDate &&
              p.eventStartDate >= today &&
              p.lifecycleStatus !== "CANCELLED" &&
              p.lifecycleStatus !== "COMPLETED",
          )
          .sort((a, b) =>
            (a.eventStartDate ?? "").localeCompare(b.eventStartDate ?? ""),
          )
          .slice(0, 6);
        setUpcomingProjects(upcoming);
      })
      .finally(() => setLoading(false));
  }, []);

  const kpis = data?.kpis;

  const revenueData = (data?.revenueTrend ?? []).map((r) => ({
    label: r.label,
    "Valor total": r.totalMzn,
    Recebido: r.paidMzn,
  }));
  const projectDonut = (data?.projectsByLifecycle ?? [])
    .filter((d) => d.count > 0)
    .map((d) => ({
      name: LIFECYCLE_LABELS[d.status] ?? d.status,
      value: d.count,
      fill: LIFECYCLE_COLORS[d.status] ?? "#94a3b8",
    }));
  const leadBars = (data?.leadsByStatus ?? [])
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count)
    .map((d) => ({
      name: LEAD_LABELS[d.status] ?? d.status,
      value: d.count,
      fill: LEAD_COLORS[d.status] ?? "#94a3b8",
    }));

  // DnD
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as WidgetId);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (!over || active.id === over.id) return;
    const oldIndex = widgetOrder.indexOf(active.id as WidgetId);
    const newIndex = widgetOrder.indexOf(over.id as WidgetId);
    const newOrder = arrayMove(widgetOrder, oldIndex, newIndex);
    setWidgetOrder(newOrder);
    localStorage.setItem(LS_KEY, JSON.stringify(newOrder));
  }

  function resetOrder() {
    setWidgetOrder(DEFAULT_ORDER);
    localStorage.removeItem(LS_KEY);
  }

  // ── Widget render map ────────────────────────────────────────────────────────

  const widgetMap: Record<WidgetId, React.ReactNode> = {
    "kpi-cards": (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {hasSection("LEADS") && (
          <KpiCard
            label="Pedidos em aberto"
            value={kpis?.leads.total ?? 0}
            sub={`+${kpis?.leads.newThisMonth ?? 0} este mês`}
            accent="bg-violet-50 text-violet-600"
            icon={<ClipboardList className="h-4 w-4" />}
            loading={loading}
          />
        )}
        {hasSection("PROPOSALS") && (
          <KpiCard
            label="Propostas pendentes"
            value={kpis?.proposals.pendingCount ?? 0}
            sub={`${kpis?.proposals.total ?? 0} no total`}
            accent="bg-blue-50 text-blue-600"
            icon={<FileText className="h-4 w-4" />}
            loading={loading}
          />
        )}
        {hasSection("PROJECTS") && (
          <KpiCard
            label="Projectos activos"
            value={kpis?.projects.active ?? 0}
            sub={`${kpis?.projects.total ?? 0} no total`}
            accent="bg-emerald-50 text-emerald-600"
            icon={<FolderOpen className="h-4 w-4" />}
            loading={loading}
          />
        )}
        {hasSection("TASKS") && (
          <KpiCard
            label="Tarefas em atraso"
            value={kpis?.tasks.overdue ?? 0}
            sub={`${kpis?.tasks.total ?? 0} tarefas no total`}
            accent={
              kpis?.tasks.overdue
                ? "bg-rose-50 text-rose-500"
                : "bg-slate-100 text-slate-400"
            }
            icon={<AlertCircle className="h-4 w-4" />}
            loading={loading}
          />
        )}
      </div>
    ),

    "revenue-chart": (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-800 mb-0.5">
          Receita — últimos 12 meses
        </h2>
        <p className="text-xs text-slate-400 mb-5">
          Valor total de projectos vs. montante recebido (MZN)
        </p>
        {loading ? (
          <Skeleton className="h-56 w-full" />
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart
              data={revenueData}
              margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="gradTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16a34a" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradPaid" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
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
                tickFormatter={fmtMzn}
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                width={40}
              />
              <Tooltip content={<RevenueTooltip />} />
              <Legend
                formatter={(v) => (
                  <span className="text-xs text-slate-500">{v}</span>
                )}
                iconType="circle"
                iconSize={8}
              />
              <Area
                type="monotone"
                dataKey="Valor total"
                stroke="#16a34a"
                strokeWidth={2}
                fill="url(#gradTotal)"
                dot={false}
                activeDot={{ r: 4 }}
              />
              <Area
                type="monotone"
                dataKey="Recebido"
                stroke="#3b82f6"
                strokeWidth={2}
                fill="url(#gradPaid)"
                dot={false}
                activeDot={{ r: 4 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    ),

    "leads-chart": (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-800 mb-0.5">
          Pedidos por estado
        </h2>
        <p className="text-xs text-slate-400 mb-5">
          Distribuição actual dos pedidos em cada fase
        </p>
        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : leadBars.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-xs text-slate-300">
            Sem dados
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart
              data={leadBars}
              margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#f1f5f9"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                width={28}
              />
              <Tooltip
                content={<CountTooltip />}
                cursor={{ fill: "#f8fafc" }}
              />
              <Bar
                dataKey="value"
                name="Pedidos"
                radius={[6, 6, 0, 0]}
                maxBarSize={52}
              >
                {leadBars.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    ),

    "projects-chart": (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-800 mb-0.5">
          Projectos por estado
        </h2>
        <p className="text-xs text-slate-400 mb-5">
          Distribuição actual por fase do ciclo de vida
        </p>
        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : projectDonut.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-xs text-slate-300">
            Sem dados
          </div>
        ) : (
          <div className="flex items-center gap-6">
            <ResponsiveContainer width="55%" height={200}>
              <PieChart>
                <Pie
                  data={projectDonut}
                  cx="50%"
                  cy="50%"
                  innerRadius={0}
                  outerRadius={85}
                  paddingAngle={2}
                  dataKey="value"
                  labelLine={false}
                  label={DonutLabel}
                >
                  {projectDonut.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip content={<CountTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-2.5">
              {projectDonut.map((d) => (
                <div
                  key={d.name}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: d.fill }}
                    />
                    <span className="text-slate-600">{d.name}</span>
                  </div>
                  <span className="font-semibold text-slate-700">
                    {d.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    ),

    "upcoming-events": (
      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-slate-400" />
            <h2 className="text-sm font-semibold text-slate-800">
              Próximos eventos
            </h2>
          </div>
          <a
            href="/admin/calendar"
            className="text-xs text-primary hover:underline"
          >
            Ver calendário
          </a>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : upcomingProjects.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-300">
            Nenhum evento próximo
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {upcomingProjects.map((p) => (
              <a
                key={p.id}
                href={`/admin/projects/${p.id}`}
                className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/60 transition-colors group"
              >
                <div className="flex flex-col items-center justify-center h-10 w-10 rounded-xl bg-primary/8 shrink-0">
                  <span className="text-[10px] font-semibold text-primary uppercase leading-none">
                    {p.eventStartDate
                      ? new Date(p.eventStartDate).toLocaleDateString("pt-MZ", {
                          month: "short",
                        })
                      : "—"}
                  </span>
                  <span className="text-base font-bold text-primary leading-none">
                    {p.eventStartDate
                      ? new Date(p.eventStartDate).getDate()
                      : "—"}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">
                    {p.name}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {p.client?.name ?? "—"}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor:
                        (LIFECYCLE_COLORS[p.lifecycleStatus] ?? "#94a3b8") +
                        "22",
                      color: LIFECYCLE_COLORS[p.lifecycleStatus] ?? "#94a3b8",
                    }}
                  >
                    {LIFECYCLE_LABELS[p.lifecycleStatus] ?? p.lifecycleStatus}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-400 transition-colors" />
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    ),

    "recent-leads": (
      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-slate-400" />
            <h2 className="text-sm font-semibold text-slate-800">
              Pedidos recentes
            </h2>
          </div>
          <a
            href="/admin/orders"
            className="text-xs text-primary hover:underline"
          >
            Ver todos
          </a>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : (data?.recentLeads ?? []).length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-300">
            Sem pedidos
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {(data?.recentLeads ?? []).slice(0, 6).map((l) => (
              <a
                key={l.id}
                href={`/admin/orders/${l.id}`}
                className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50/60 transition-colors group"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">
                    {l.eventName}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {l.clientName}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor:
                        (PRIORITY_COLORS[l.priority] ?? "#94a3b8") + "22",
                      color: PRIORITY_COLORS[l.priority] ?? "#94a3b8",
                    }}
                  >
                    {PRIORITY_LABELS[l.priority] ?? l.priority}
                  </span>
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor:
                        (LEAD_COLORS[l.status] ?? "#94a3b8") + "22",
                      color: LEAD_COLORS[l.status] ?? "#94a3b8",
                    }}
                  >
                    {LEAD_LABELS[l.status] ?? l.status}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {fmtDate(l.createdAt)}
                  </span>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    ),
  };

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
          <div className="grid grid-cols-2 gap-5">
            {widgetOrder
              .filter((id) => {
                const section = WIDGET_SECTION[id];
                return !section || hasSection(section);
              })
              .map((id) => (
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
