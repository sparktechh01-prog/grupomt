"use client";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  List,
  MapPin,
  Search,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { exportCalendarToPdf } from "@/lib/export-calendar";
import {
  type CalendarProject,
  listProjects,
  type ProjectLifecycleStatus,
} from "@/lib/projects-api";

// ── Date helpers ──────────────────────────────────────────────────────────

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function parseDate(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(d.getDate() + n);
  return r;
}
function diffDays(a: Date, b: Date) {
  return Math.floor((a.getTime() - b.getTime()) / 86_400_000);
}
function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function endOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);
}
function isSameDay(a: Date, b: Date) {
  return ymd(a) === ymd(b);
}
function isSameMonth(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

function toYMD(s: string | null | undefined): string | undefined {
  return s ? s.slice(0, 10) : undefined;
}

function projStart(p: CalendarProject) {
  const s = toYMD(p.setupStartDate) ?? toYMD(p.eventStartDate);
  return s ? parseDate(s) : null;
}
function projEnd(p: CalendarProject) {
  const e =
    toYMD(p.teardownEndDate) ??
    toYMD(p.eventEndDate) ??
    toYMD(p.eventStartDate);
  return e ? parseDate(e) : null;
}

function buildGrid(month: Date): Date[][] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const sun = new Date(first);
  sun.setDate(1 - first.getDay());
  return Array.from({ length: 6 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => addDays(sun, w * 7 + d)),
  );
}

function fmtDateRange(start?: string, end?: string) {
  if (!start) return null;
  const s = parseDate(start);
  if (!end || start === end)
    return s.toLocaleDateString("pt-MZ", { day: "2-digit", month: "short" });
  const e = parseDate(end);
  if (s.getMonth() === e.getMonth())
    return `${s.getDate()}–${e.getDate()} ${e.toLocaleDateString("pt-MZ", { month: "short" })}`;
  return `${s.toLocaleDateString("pt-MZ", { day: "2-digit", month: "short" })} – ${e.toLocaleDateString("pt-MZ", { day: "2-digit", month: "short" })}`;
}

const fmtMZN = (v: number) =>
  new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    maximumFractionDigits: 0,
  }).format(v);

// ── Status config ─────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  ProjectLifecycleStatus,
  { label: string; barClass: string; badgeClass: string; monthClass: string }
> = {
  PLANNED: {
    label: "Planeado",
    barClass: "bg-blue-500",
    badgeClass: "bg-blue-50 text-blue-700",
    monthClass: "bg-blue-50 text-blue-600",
  },
  CONFIRMED: {
    label: "Confirmado",
    barClass: "bg-amber-500",
    badgeClass: "bg-amber-50 text-amber-600",
    monthClass: "bg-amber-50 text-amber-600",
  },
  IN_PROGRESS: {
    label: "Em curso",
    barClass: "bg-primary",
    badgeClass: "bg-primary/10 text-primary",
    monthClass: "bg-primary/10 text-primary",
  },
  COMPLETED: {
    label: "Concluído",
    barClass: "bg-slate-400",
    badgeClass: "bg-slate-100 text-slate-500",
    monthClass: "bg-slate-100 text-slate-500",
  },
  CANCELLED: {
    label: "Cancelado",
    barClass: "bg-red-400",
    badgeClass: "bg-red-50 text-red-500",
    monthClass: "bg-red-50 text-red-500",
  },
};

// ── Layout de eventos por semana ─────────────────────────────────────────

const MAX_LANES = 3;

interface WeekEvent {
  project: CalendarProject;
  startCol: number;
  endCol: number;
  startsHere: boolean;
  endsHere: boolean;
  lane: number;
}

function getWeekLayout(
  weekDays: Date[],
  projects: CalendarProject[],
): { visible: WeekEvent[]; overflow: number[] } {
  const ws = startOfDay(weekDays[0]);
  const we = endOfDay(weekDays[6]);

  const events: WeekEvent[] = projects
    .filter((p) => {
      const s = projStart(p);
      const e = projEnd(p);
      return s && e && s <= we && e >= ws;
    })
    .map((p) => {
      const s = projStart(p)!;
      const e = projEnd(p)!;
      return {
        project: p,
        startCol: Math.max(0, diffDays(s, ws)),
        endCol: Math.min(6, diffDays(e, ws)),
        startsHere: s >= ws,
        endsHere: e <= we,
        lane: -1,
      };
    })
    .sort(
      (a, b) =>
        a.startCol - b.startCol ||
        b.endCol - b.startCol - (a.endCol - a.startCol),
    );

  const laneEnds: number[] = [];
  for (const ev of events) {
    let lane = laneEnds.findIndex((end) => end < ev.startCol);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = ev.endCol;
    ev.lane = lane;
  }

  return {
    visible: events.filter((e) => e.lane < MAX_LANES),
    overflow: weekDays.map(
      (_, col) =>
        events.filter(
          (e) => e.lane >= MAX_LANES && e.startCol <= col && e.endCol >= col,
        ).length,
    ),
  };
}

// ── Painel de detalhe ─────────────────────────────────────────────────────

function DetailPanel({
  project,
  onClose,
}: {
  project: CalendarProject;
  onClose: () => void;
}) {
  const cfg = STATUS_CONFIG[project.lifecycleStatus];

  function PhaseRow({
    label,
    start,
    end,
  }: {
    label: string;
    start?: string;
    end?: string;
  }) {
    const range = fmtDateRange(start, end);
    if (!range) return null;
    return (
      <div className="flex justify-between items-start text-sm">
        <span className="text-slate-400">{label}</span>
        <span className="text-slate-700 font-medium text-right">{range}</span>
      </div>
    );
  }

  return (
    <div className="w-72 shrink-0 rounded-2xl border border-slate-200/80 bg-white p-5 space-y-4 self-start sticky top-6">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 leading-snug">
          {project.name}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex items-center gap-2">
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${cfg.badgeClass}`}
        >
          {cfg.label}
        </span>
        <span className="text-xs text-slate-400">
          {project.category === "EVENTO" ? "Evento" : "Branding"}
        </span>
      </div>

      <div>
        <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">
          Cliente
        </p>
        <p className="text-sm font-medium text-slate-800">
          {project.client?.company ?? project.client?.name ?? "—"}
        </p>
      </div>

      {project.location && (
        <div className="flex items-start gap-2 text-sm text-slate-500">
          <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-400" />
          <span>{project.location}</span>
        </div>
      )}

      <div className="space-y-2 border-t border-slate-100 pt-4">
        <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">
          Fases
        </p>
        <PhaseRow
          label="Montagem"
          start={toYMD(project.setupStartDate)}
          end={toYMD(project.setupEndDate)}
        />
        <PhaseRow
          label="Evento"
          start={toYMD(project.eventStartDate)}
          end={toYMD(project.eventEndDate)}
        />
        <PhaseRow
          label="Desmontagem"
          start={toYMD(project.teardownStartDate)}
          end={toYMD(project.teardownEndDate)}
        />
      </div>

      {project.totalValueMzn != null && (
        <div className="border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-400 uppercase tracking-wide">
            Valor total
          </p>
          <p className="text-lg font-semibold text-slate-900 mt-0.5">
            {fmtMZN(Number(project.totalValueMzn))}
          </p>
        </div>
      )}
    </div>
  );
}

// ── Chip de data (mini calendário) ────────────────────────────────────────

function DateChip({
  date,
  status,
}: {
  date: Date;
  status: ProjectLifecycleStatus;
}) {
  const cfg = STATUS_CONFIG[status];
  const day = date.getDate();
  const month = date
    .toLocaleDateString("pt-MZ", { month: "short" })
    .replace(".", "")
    .toUpperCase();
  const year = date.getFullYear();

  return (
    <div className="shrink-0 w-14 rounded-xl overflow-hidden border border-slate-200 text-center select-none">
      <div
        className={`py-0.5 text-[10px] font-bold tracking-widest ${cfg.monthClass}`}
      >
        {month}
      </div>
      <div className="bg-white py-1">
        <p className="text-2xl font-bold text-slate-900 tabular-nums leading-none">
          {day}
        </p>
        <p className="text-[10px] font-medium text-slate-400 mt-0.5">{year}</p>
      </div>
    </div>
  );
}

// ── Vista agenda ──────────────────────────────────────────────────────────

function AgendaView({
  projects,
  onSelect,
}: {
  projects: CalendarProject[];
  onSelect: (p: CalendarProject) => void;
}) {
  const sorted = [...projects]
    .filter((p) => projStart(p) !== null)
    .sort((a, b) => projStart(a)!.getTime() - projStart(b)!.getTime());

  if (sorted.length === 0)
    return (
      <p className="text-center py-20 text-sm text-slate-400">
        Nenhum projecto encontrado.
      </p>
    );

  return (
    <div className="space-y-2">
      {sorted.map((p) => {
        const cfg = STATUS_CONFIG[p.lifecycleStatus];
        const s = projStart(p)!;
        const e = projEnd(p)!;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelect(p)}
            className="w-full text-left flex items-stretch rounded-2xl border border-slate-200/80 bg-white overflow-hidden hover:shadow-sm transition-shadow"
          >
            <div className={`w-1 shrink-0 ${cfg.barClass}`} />
            <div className="flex items-center gap-4 px-5 py-4 flex-1 min-w-0">
              <DateChip date={s} status={p.lifecycleStatus} />
              <div className="h-10 w-px bg-slate-100 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-900 truncate">{p.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {p.client?.company ?? p.client?.name ?? "—"}
                </p>
                {p.location && (
                  <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1 truncate">
                    <MapPin className="h-3 w-3 shrink-0" /> {p.location}
                  </p>
                )}
              </div>
              <div className="shrink-0 text-right space-y-1">
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${cfg.badgeClass}`}
                >
                  {cfg.label}
                </span>
                <p className="text-xs text-slate-400">
                  {isSameDay(s, e)
                    ? e.toLocaleDateString("pt-MZ", {
                        day: "2-digit",
                        month: "short",
                      })
                    : `até ${e.toLocaleDateString("pt-MZ", { day: "2-digit", month: "short" })}`}
                </p>
                <p className="text-[10px] text-slate-300">
                  {p.category === "EVENTO" ? "Evento" : "Branding"}
                </p>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ── Página ────────────────────────────────────────────────────────────────

const DAYS_PT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

type ViewMode = "month" | "agenda";

const ALL_STATUSES = Object.keys(STATUS_CONFIG) as ProjectLifecycleStatus[];

export default function AdminCalendarPage() {
  const today = new Date();
  const [month, setMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [view, setView] = useState<ViewMode>("month");
  const [selected, setSelected] = useState<CalendarProject | null>(null);
  const [projects, setProjects] = useState<CalendarProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterStatuses, setFilterStatuses] = useState<
    Set<ProjectLifecycleStatus>
  >(new Set());
  const [filterCategory, setFilterCategory] = useState<
    "" | "EVENTO" | "BRANDING"
  >("");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(null);
    listProjects({ limit: 100 })
      .then((res) => setProjects(res.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const grid = buildGrid(month);
  const monthLabel = month.toLocaleDateString("pt-MZ", {
    month: "long",
    year: "numeric",
  });

  function prevMonth() {
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1));
  }
  function nextMonth() {
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1));
  }
  function goToday() {
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
  }

  function toggleStatus(s: ProjectLifecycleStatus) {
    setFilterStatuses((prev) => {
      const next = new Set(prev);
      next.has(s) ? next.delete(s) : next.add(s);
      return next;
    });
  }

  const activeFilterCount =
    filterStatuses.size + (filterCategory ? 1 : 0) + (search ? 1 : 0);

  function clearFilters() {
    setFilterStatuses(new Set());
    setFilterCategory("");
    setSearch("");
  }

  const searchLower = search.toLowerCase();
  const visibleProjects = (
    view === "agenda"
      ? projects
      : projects.filter((p) => {
          const s = projStart(p);
          const e = projEnd(p);
          const ms = new Date(month.getFullYear(), month.getMonth(), 1);
          const me = endOfDay(
            new Date(month.getFullYear(), month.getMonth() + 1, 0),
          );
          return s && e && s <= me && e >= ms;
        })
  )
    .filter(
      (p) => filterStatuses.size === 0 || filterStatuses.has(p.lifecycleStatus),
    )
    .filter((p) => !filterCategory || p.category === filterCategory)
    .filter(
      (p) =>
        !searchLower ||
        p.name.toLowerCase().includes(searchLower) ||
        (p.client?.name ?? "").toLowerCase().includes(searchLower) ||
        (p.client?.company ?? "").toLowerCase().includes(searchLower) ||
        (p.location ?? "").toLowerCase().includes(searchLower),
    );

  async function handleExportPdf() {
    if (exporting || visibleProjects.length === 0) return;
    setExporting(true);
    try {
      await exportCalendarToPdf(visibleProjects, {
        periodLabel: view === "month" ? monthLabel : "Todos os projectos",
      });
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Barra principal */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={prevMonth}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={nextMonth}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <h2 className="text-base font-semibold text-slate-900 capitalize min-w-40">
          {monthLabel}
        </h2>

        <button
          type="button"
          onClick={goToday}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
        >
          Hoje
        </button>

        <div className="relative ml-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar projecto…"
            className="h-9 w-52 rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
          />
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setView("month")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              view === "month"
                ? "bg-slate-100 text-slate-800"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" /> Mês
          </button>
          <button
            type="button"
            onClick={() => setView("agenda")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              view === "agenda"
                ? "bg-slate-100 text-slate-800"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <List className="h-3.5 w-3.5" /> Lista
          </button>
        </div>

        <button
          type="button"
          onClick={handleExportPdf}
          disabled={exporting || loading || visibleProjects.length === 0}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 h-9 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
        >
          <Download className="h-3.5 w-3.5" />
          {exporting ? "A gerar…" : "Exportar PDF"}
        </button>
      </div>

      {/* Barra de filtros */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">
          Filtros
        </span>

        {/* Status pills */}
        {ALL_STATUSES.map((s) => {
          const cfg = STATUS_CONFIG[s];
          const active = filterStatuses.has(s);
          return (
            <button
              key={s}
              type="button"
              onClick={() => toggleStatus(s)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                active
                  ? `${cfg.badgeClass} border-current`
                  : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${cfg.barClass}`} />
              {cfg.label}
            </button>
          );
        })}

        <div className="w-px h-4 bg-slate-200 mx-1" />

        {/* Categoria */}
        {(["", "EVENTO", "BRANDING"] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCategory(cat)}
            className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
              filterCategory === cat
                ? "bg-slate-800 text-white border-slate-800"
                : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700"
            }`}
          >
            {cat === ""
              ? "Todas categorias"
              : cat === "EVENTO"
                ? "Evento"
                : "Branding"}
          </button>
        ))}

        {/* Limpar filtros */}
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearFilters}
            className="flex items-center gap-1 ml-1 text-xs text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="h-3 w-3" /> Limpar filtros
          </button>
        )}

        {/* Contagem */}
        {!loading && (
          <span className="ml-auto text-xs text-slate-400">
            {visibleProjects.length} projecto
            {visibleProjects.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* Estado de carregamento / erro */}
      {loading && (
        <p className="text-center py-8 text-sm text-slate-400">
          A carregar projectos…
        </p>
      )}
      {error && (
        <p className="text-center py-8 text-sm text-red-500">{error}</p>
      )}

      {/* Conteúdo */}
      {!loading && !error && (
        <div className="flex gap-5 items-start">
          {/* Vista mês */}
          {view === "month" && (
            <div className="flex-1 min-w-0 rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
              <div className="grid grid-cols-7 border-b border-slate-100">
                {DAYS_PT.map((d) => (
                  <div
                    key={d}
                    className="py-2.5 text-center text-xs font-semibold text-slate-400 uppercase tracking-wide"
                  >
                    {d}
                  </div>
                ))}
              </div>

              {grid.map((weekDays, wi) => {
                const { visible, overflow } = getWeekLayout(
                  weekDays,
                  visibleProjects,
                );
                return (
                  <div
                    key={wi}
                    className="relative border-b border-slate-100 last:border-b-0"
                    style={{ minHeight: "130px" }}
                  >
                    <div
                      className="grid grid-cols-7 divide-x divide-slate-100"
                      style={{ minHeight: "130px" }}
                    >
                      {weekDays.map((day, col) => {
                        const isToday = isSameDay(day, today);
                        const inMonth = isSameMonth(day, month);
                        return (
                          <div
                            key={ymd(day)}
                            className="relative p-1.5"
                            style={{ minHeight: "130px" }}
                          >
                            <span
                              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                                isToday
                                  ? "bg-primary text-white font-semibold"
                                  : inMonth
                                    ? "text-slate-700"
                                    : "text-slate-300"
                              }`}
                            >
                              {day.getDate()}
                            </span>
                            {overflow[col] > 0 && (
                              <span className="absolute bottom-1.5 left-2 text-xs text-slate-400">
                                +{overflow[col]}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="absolute inset-x-0 top-8 pointer-events-none">
                      {visible.map((ev, idx) => {
                        const cfg = STATUS_CONFIG[ev.project.lifecycleStatus];
                        return (
                          <button
                            key={`${ev.project.id}-w${wi}-${idx}`}
                            type="button"
                            title={ev.project.name}
                            onClick={() => setSelected(ev.project)}
                            className={`absolute h-5 text-white text-xs font-medium truncate px-2 transition-opacity hover:opacity-80 ${cfg.barClass} ${
                              ev.startsHere ? "rounded-l-full" : ""
                            } ${ev.endsHere ? "rounded-r-full" : ""}`}
                            style={{
                              left: `calc(${(ev.startCol / 7) * 100}% + 2px)`,
                              width: `calc(${((ev.endCol - ev.startCol + 1) / 7) * 100}% - 4px)`,
                              top: `${ev.lane * 22}px`,
                              pointerEvents: "auto",
                            }}
                          >
                            {ev.startsHere && ev.project.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Vista agenda */}
          {view === "agenda" && (
            <div className="flex-1 min-w-0">
              <AgendaView projects={visibleProjects} onSelect={setSelected} />
            </div>
          )}

          {/* Painel de detalhe */}
          {selected && (
            <DetailPanel project={selected} onClose={() => setSelected(null)} />
          )}
        </div>
      )}
    </div>
  );
}
