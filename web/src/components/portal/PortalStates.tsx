import type { LucideIcon } from "lucide-react";
import { Loader2 } from "lucide-react";

export function PortalLoading({ label = "A carregar…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-16 text-slate-400">
      <Loader2 className="h-6 w-6 animate-spin" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function PortalError({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-red-100 bg-red-50/60 p-8 text-center">
      <p className="text-sm font-medium text-red-500">{message}</p>
    </div>
  );
}

export function PortalEmpty({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
        <Icon className="h-5 w-5 text-slate-400" />
      </div>
      <p className="text-sm font-medium text-slate-500">{title}</p>
      {description && (
        <p className="text-xs text-slate-400 mt-1">{description}</p>
      )}
    </div>
  );
}

export const DEFAULT_ERROR_MESSAGE =
  "Não foi possível carregar os dados. Tente novamente.";
