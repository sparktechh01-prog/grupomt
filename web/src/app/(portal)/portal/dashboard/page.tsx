"use client";

import {
  Banknote,
  CalendarClock,
  CalendarDays,
  FolderKanban,
  LayoutGrid,
  MapPin,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  DEFAULT_ERROR_MESSAGE,
  PortalEmpty,
  PortalError,
  PortalLoading,
} from "@/components/portal/PortalStates";
import { ApiError } from "@/lib/api";
import {
  CATEGORY_LABEL,
  EXTERNAL_STATUS_COLOR,
  EXTERNAL_STATUS_LABEL,
  getMyPayments,
  getMyProjects,
  type PortalPayment,
  type PortalProject,
} from "@/lib/portal-api";
import {
  PROJECT_STATUS_HEX,
  PROJECT_STATUS_LABEL,
  PROJECT_STATUS_ORDER,
} from "@/lib/project-status";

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

function fmtMzn(val: number) {
  return new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    minimumFractionDigits: 0,
  }).format(val);
}

function fmtMznCompact(val: number) {
  return new Intl.NumberFormat("pt-MZ", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(val);
}

function KpiCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="text-lg font-bold text-slate-900 leading-tight mt-0.5 truncate">
          {value}
        </p>
        {hint && (
          <p className="text-xs text-slate-400 mt-0.5 truncate">{hint}</p>
        )}
      </div>
    </div>
  );
}

export default function PortalDashboardPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<PortalProject[]>([]);
  const [payments, setPayments] = useState<PortalPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getMyProjects(), getMyPayments()])
      .then(([p, pay]) => {
        if (cancelled) return;
        setProjects(p);
        setPayments(pay);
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

  const kpis = useMemo(() => {
    const totalPaid = payments.reduce((sum, p) => sum + Number(p.amountMzn), 0);
    const inProgress = projects.filter(
      (p) => p.lifecycleStatus === "IN_PROGRESS",
    ).length;
    const today = new Date();
    const nextEvent = projects
      .filter((p) => p.eventStartDate && new Date(p.eventStartDate) >= today)
      .sort(
        (a, b) =>
          new Date(a.eventStartDate!).getTime() -
          new Date(b.eventStartDate!).getTime(),
      )[0];
    return { totalPaid, inProgress, nextEvent };
  }, [projects, payments]);

  const statusChartData = useMemo(() => {
    return PROJECT_STATUS_ORDER.map((status) => ({
      status,
      label: PROJECT_STATUS_LABEL[status],
      count: projects.filter((p) => p.lifecycleStatus === status).length,
    })).filter((d) => d.count > 0);
  }, [projects]);

  const paymentsChartData = useMemo(() => {
    const months: { key: string; label: string; total: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d
          .toLocaleDateString("pt-MZ", { month: "short" })
          .replace(".", ""),
        total: 0,
      });
    }
    for (const p of payments) {
      const d = new Date(p.paidAt);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const bucket = months.find((m) => m.key === key);
      if (bucket) bucket.total += Number(p.amountMzn);
    }
    return months;
  }, [payments]);

  return (
    <div className="space-y-6">
      {loading ? (
        <PortalLoading />
      ) : error ? (
        <PortalError message={error} />
      ) : projects.length === 0 ? (
        <PortalEmpty
          icon={LayoutGrid}
          title="Ainda não tem projectos associados."
          description="Assim que um projecto for criado, aparecerá aqui."
        />
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <KpiCard
              icon={FolderKanban}
              label="Projectos"
              value={String(projects.length)}
            />
            <KpiCard
              icon={CalendarClock}
              label="Em execução"
              value={String(kpis.inProgress)}
            />
            <KpiCard
              icon={Banknote}
              label="Total pago"
              value={fmtMzn(kpis.totalPaid)}
            />
            <KpiCard
              icon={CalendarDays}
              label="Próximo evento"
              value={
                kpis.nextEvent ? fmtDate(kpis.nextEvent.eventStartDate) : "—"
              }
              hint={kpis.nextEvent?.name}
            />
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-700 mb-1">
                Projectos por estado
              </h2>
              <p className="text-xs text-slate-400 mb-3">Distribuição actual</p>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusChartData}
                      dataKey="count"
                      nameKey="label"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={2}
                    >
                      {statusChartData.map((d) => (
                        <Cell
                          key={d.status}
                          fill={PROJECT_STATUS_HEX[d.status]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => [String(v), "Projectos"]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2">
                {statusChartData.map((d) => (
                  <div
                    key={d.status}
                    className="flex items-center gap-1.5 text-xs text-slate-500"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: PROJECT_STATUS_HEX[d.status] }}
                    />
                    {d.label} ({d.count})
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-3 rounded-2xl border border-slate-200/80 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-700 mb-1">
                Pagamentos
              </h2>
              <p className="text-xs text-slate-400 mb-3">Últimos 6 meses</p>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={paymentsChartData}
                    margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#f1f5f9"
                    />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 12, fill: "#94a3b8" }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 12, fill: "#94a3b8" }}
                      tickFormatter={(v: number) => fmtMznCompact(v)}
                      width={44}
                    />
                    <Tooltip formatter={(v) => [fmtMzn(Number(v)), "Pago"]} />
                    <Bar dataKey="total" fill="#20943C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Projectos */}
          <div>
            <h2 className="text-sm font-semibold text-slate-700 mb-3">
              Os meus projectos
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {projects.map((p) => {
                const progress = Math.max(
                  0,
                  Math.min(100, Number(p.progressPct ?? 0)),
                );
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => router.push(`/portal/projects/${p.id}`)}
                    className="text-left rounded-2xl border border-slate-200/80 bg-white overflow-hidden hover:shadow-md active:scale-[0.99] transition-all"
                  >
                    <div className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">
                            {p.name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {CATEGORY_LABEL[p.category]}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${EXTERNAL_STATUS_COLOR[p.lifecycleStatus]}`}
                        >
                          {EXTERNAL_STATUS_LABEL[p.lifecycleStatus]}
                        </span>
                      </div>

                      {p.location && (
                        <p className="flex items-center gap-1.5 text-xs text-slate-500">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          {p.location}
                        </p>
                      )}

                      {p.eventStartDate && (
                        <p className="flex items-center gap-1.5 text-xs text-slate-500">
                          <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                          {fmtDate(p.eventStartDate)}
                          {p.eventEndDate &&
                            p.eventEndDate !== p.eventStartDate && (
                              <span> → {fmtDate(p.eventEndDate)}</span>
                            )}
                        </p>
                      )}

                      <div>
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                          <span>Progresso</span>
                          <span className="font-medium text-slate-500">
                            {progress}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100">
                          <div
                            className="h-1.5 rounded-full bg-primary transition-all"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
