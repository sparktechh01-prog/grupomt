"use client";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  List,
  MapPin,
  PartyPopper,
  Search,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_ERROR_MESSAGE,
  PortalError,
  PortalLoading,
} from "@/components/portal/PortalStates";
import { ApiError } from "@/lib/api";
import { getMzHolidaysInRange, type Holiday } from "@/lib/mz-holidays";
import {
  EXTERNAL_STATUS_COLOR,
  EXTERNAL_STATUS_LABEL,
  getMyProjects,
  type PortalProject,
} from "@/lib/portal-api";
import { PROJECT_STATUS_LABEL, type ProjectStatus } from "@/lib/project-status";

// ── Helpers de datas ─────────────────────────────────────────────────────

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function parseDate(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function toYMD(s: string | null | undefined) {
  return s ? s.slice(0, 10) : undefined;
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
function eventStart(p: PortalProject) {
  const s = toYMD(p.eventStartDate);
  return s ? parseDate(s) : null;
}
function eventEnd(p: PortalProject) {
  const e = toYMD(p.eventEndDate) ?? toYMD(p.eventStartDate);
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
function fmtDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso)
    .toLocaleDateString("pt-MZ", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(".", "");
}

// ── Estados/cores das barras (mesma paleta do EXTERNAL_STATUS_COLOR, versão bar) ──

const STATUS_BAR: Record<ProjectStatus, string> = {
  PLANNED: "bg-slate-400",
  CONFIRMED: "bg-amber-500",
  IN_PROGRESS: "bg-primary",
  COMPLETED: "bg-emerald-500",
  CANCELLED: "bg-red-400",
};

// ── Layout de eventos por semana (barras multi-dia) ───────────────────────

const MAX_LANES = 3;

interface WeekEvent {
  project: PortalProject;
  startCol: number;
  endCol: number;
  startsHere: boolean;
  endsHere: boolean;
  lane: number;
}

function getWeekLayout(
  weekDays: Date[],
  projects: PortalProject[],
): { visible: WeekEvent[]; overflow: number[] } {
  const ws = startOfDay(weekDays[0]);
  const we = endOfDay(weekDays[6]);

  const events: WeekEvent[] = projects
    .filter((p) => {
      const s = eventStart(p);
      const e = eventEnd(p);
      return s && e && s <= we && e >= ws;
    })
    .map((p) => {
      const s = eventStart(p)!;
      const e = eventEnd(p)!;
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

// ── Painel de detalhe ──────────────────────────────────────────────────────

function DetailPanel({
  project,
  onClose,
  onOpen,
}: {
  project: PortalProject;
  onClose: () => void;
  onOpen: () => void;
}) {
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

      <div className="flex items-center gap-2 flex-wrap">
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${EXTERNAL_STATUS_COLOR[project.lifecycleStatus]}`}
        >
          {EXTERNAL_STATUS_LABEL[project.lifecycleStatus]}
        </span>
        <span className="text-xs text-slate-400">
          {project.category === "EVENTO" ? "Evento" : "Branding"}
        </span>
      </div>

      {project.location && (
        <div className="flex items-start gap-2 text-sm text-slate-500">
          <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-400" />
          <span>{project.location}</span>
        </div>
      )}

      <div className="space-y-2 border-t border-slate-100 pt-4">
        <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">
          Evento
        </p>
        <div className="flex justify-between items-start text-sm">
          <span className="text-slate-400">Datas</span>
          <span className="text-slate-700 font-medium text-right">
            {fmtDateRange(
              toYMD(project.eventStartDate),
              toYMD(project.eventEndDate),
            ) ?? "—"}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="w-full rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
      >
        Ver projecto
      </button>
    </div>
  );
}

// ── Vista agenda ──────────────────────────────────────────────────────────

function AgendaView({
  projects,
  onSelect,
}: {
  projects: PortalProject[];
  onSelect: (p: PortalProject) => void;
}) {
  const sorted = [...projects]
    .filter((p) => eventStart(p) !== null)
    .sort((a, b) => eventStart(a)!.getTime() - eventStart(b)!.getTime());

  if (sorted.length === 0)
    return (
      <p className="text-center py-20 text-sm text-slate-400">
        Nenhum evento encontrado.
      </p>
    );

  return (
    <div className="space-y-2">
      {sorted.map((p) => {
        const s = eventStart(p)!;
        const e = eventEnd(p)!;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelect(p)}
            className="w-full text-left flex items-stretch rounded-2xl border border-slate-200/80 bg-white overflow-hidden hover:shadow-sm transition-shadow"
          >
            <div className={`w-1 shrink-0 ${STATUS_BAR[p.lifecycleStatus]}`} />
            <div className="flex items-center gap-4 px-5 py-4 flex-1 min-w-0">
              <div className="shrink-0 w-14 text-center">
                <p className="text-xl font-bold text-slate-900 tabular-nums">
                  {s.getDate()}
                </p>
                <p className="text-xs text-slate-400">
                  {s.toLocaleDateString("pt-MZ", {
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
              <div className="h-10 w-px bg-slate-100 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-900 truncate">{p.name}</p>
                {p.location && (
                  <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1 truncate">
                    <MapPin className="h-3 w-3 shrink-0" /> {p.location}
                  </p>
                )}
              </div>
              <div className="shrink-0 text-right space-y-1">
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${EXTERNAL_STATUS_COLOR[p.lifecycleStatus]}`}
                >
                  {EXTERNAL_STATUS_LABEL[p.lifecycleStatus]}
                </span>
                {!isSameDay(s, e) && (
                  <p className="text-xs text-slate-400">
                    até{" "}
                    {e.toLocaleDateString("pt-MZ", {
                      day: "2-digit",
                      month: "short",
                    })}
                  </p>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ── Página ──────────────────────────────────────────────────────────────

const DAYS_PT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

type ViewMode = "month" | "agenda";

export default function PortalCalendarPage() {
  const router = useRouter();
  const today = new Date();
  const [month, setMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [view, setView] = useState<ViewMode>("month");
  const [selected, setSelected] = useState<PortalProject | null>(null);
  const [projects, setProjects] = useState<PortalProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    getMyProjects()
      .then((data) => {
        if (!cancelled) setProjects(data.filter((p) => p.eventStartDate));
      })
      .catch((err) => {
        if (!cancelled)
          setError(
            err instanceof ApiError ? err.message : DEFAULT_ERROR_MESSAGE,
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const grid = useMemo(() => buildGrid(month), [month]);
  const monthLabel = month.toLocaleDateString("pt-MZ", {
    month: "long",
    year: "numeric",
  });

  const holidaysByDay = useMemo(() => {
    const flat = grid.flat();
    const startYear = flat[0].getFullYear();
    const endYear = flat[flat.length - 1].getFullYear();
    const map = new Map<string, Holiday>();
    for (const h of getMzHolidaysInRange(startYear, endYear))
      map.set(h.date, h);
    return map;
  }, [grid]);

  function prevMonth() {
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1));
  }
  function nextMonth() {
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1));
  }
  function goToday() {
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
  }

  const searchLower = search.toLowerCase();
  const visibleProjects = (
    view === "agenda"
      ? projects
      : projects.filter((p) => {
          const s = eventStart(p);
          const e = eventEnd(p);
          const ms = new Date(month.getFullYear(), month.getMonth(), 1);
          const me = endOfDay(
            new Date(month.getFullYear(), month.getMonth() + 1, 0),
          );
          return s && e && s <= me && e >= ms;
        })
  ).filter(
    (p) =>
      !searchLower ||
      p.name.toLowerCase().includes(searchLower) ||
      (p.location ?? "").toLowerCase().includes(searchLower),
  );

  return (
    <div className="space-y-5">
      {loading ? (
        <PortalLoading />
      ) : error ? (
        <PortalError message={error} />
      ) : (
        <>
          {/* Cabeçalho */}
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

            {/* Legenda */}
            <div className="flex items-center gap-4 ml-2">
              {(Object.keys(PROJECT_STATUS_LABEL) as ProjectStatus[]).map(
                (s) => (
                  <div key={s} className="flex items-center gap-1.5">
                    <div
                      className={`h-2.5 w-2.5 rounded-full ${STATUS_BAR[s]}`}
                    />
                    <span className="text-xs text-slate-500">
                      {PROJECT_STATUS_LABEL[s]}
                    </span>
                  </div>
                ),
              )}
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                <span className="text-xs text-slate-500">Feriado</span>
              </div>
            </div>

            <div className="relative ml-auto">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pesquisar evento…"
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
          </div>

          {/* Conteúdo */}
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
                          const holiday = holidaysByDay.get(ymd(day));
                          return (
                            <div
                              key={ymd(day)}
                              className={`relative p-1.5 ${holiday ? "bg-amber-50/50" : ""}`}
                              style={{ minHeight: "130px" }}
                              title={holiday?.name}
                            >
                              <div className="flex items-center gap-1">
                                <span
                                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                                    isToday
                                      ? "bg-primary text-white font-semibold"
                                      : holiday && inMonth
                                        ? "text-amber-600 font-semibold"
                                        : inMonth
                                          ? "text-slate-700"
                                          : "text-slate-300"
                                  }`}
                                >
                                  {day.getDate()}
                                </span>
                                {holiday && (
                                  <PartyPopper className="h-3 w-3 text-amber-500" />
                                )}
                              </div>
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
                        {visible.map((ev, idx) => (
                          <button
                            key={`${ev.project.id}-w${wi}-${idx}`}
                            type="button"
                            title={ev.project.name}
                            onClick={() => setSelected(ev.project)}
                            className={`absolute h-5 text-white text-xs font-medium truncate px-2 transition-opacity hover:opacity-80 ${STATUS_BAR[ev.project.lifecycleStatus]} ${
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
                        ))}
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
              <DetailPanel
                project={selected}
                onClose={() => setSelected(null)}
                onOpen={() => router.push(`/portal/projects/${selected.id}`)}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
