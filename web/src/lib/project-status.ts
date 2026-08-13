// Estado único do projecto — o mesmo valor é mostrado no admin e no Portal
// do Cliente. Transições: PLANNED → CONFIRMED → IN_PROGRESS → COMPLETED,
// com CANCELLED possível a qualquer momento antes de COMPLETED.
export type ProjectStatus =
  | "PLANNED"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  PLANNED: "Planeado",
  CONFIRMED: "Confirmado",
  IN_PROGRESS: "Em execução",
  COMPLETED: "Concluído",
  CANCELLED: "Cancelado",
};

export const PROJECT_STATUS_COLOR: Record<ProjectStatus, string> = {
  PLANNED: "bg-slate-100 text-slate-600",
  CONFIRMED: "bg-amber-50 text-amber-600",
  IN_PROGRESS: "bg-blue-50 text-blue-600",
  COMPLETED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-red-50 text-red-500",
};

// Cores em hex para uso em gráficos (Recharts não aceita classes Tailwind).
export const PROJECT_STATUS_HEX: Record<ProjectStatus, string> = {
  PLANNED: "#94a3b8",
  CONFIRMED: "#d97706",
  IN_PROGRESS: "#3b82f6",
  COMPLETED: "#16a34a",
  CANCELLED: "#f43f5e",
};

export const PROJECT_STATUS_ORDER: ProjectStatus[] = [
  "PLANNED",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];
