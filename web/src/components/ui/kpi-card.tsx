export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={`rounded-xl bg-slate-100 animate-pulse ${className ?? ""}`}
    />
  );
}

interface KpiCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  accent: string;
  loading?: boolean;
}

export function KpiCard({
  label,
  value,
  sub,
  icon,
  accent,
  loading,
}: KpiCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          {label}
        </span>
        <div
          className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${accent}`}
        >
          {icon}
        </div>
      </div>
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-3 w-24" />
        </div>
      ) : (
        <div>
          <p className="text-2xl font-bold text-slate-900 leading-none">
            {value}
          </p>
          {sub && <p className="text-xs text-slate-400 mt-1.5">{sub}</p>}
        </div>
      )}
    </div>
  );
}
