// Espelha api/src/users/enums/user-role.enum.ts — mantenha os dois em sincronia.
const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Administrador",
  DIRECTOR: "Diretor",
  SALES_MANAGER: "Gestor Comercial",
  FINANCE_MANAGER: "Gestor Financeiro",
  OPS_MANAGER: "Gestor de Operações",
  PROJECT_MANAGER: "Gestor de Projeto",
  HR_MANAGER: "Gestor de RH",
  AUDITOR: "Auditor",
  CLIENT: "Cliente",
};

export function roleLabel(role?: string | null): string {
  if (!role) return "Utilizador";
  return ROLE_LABELS[role] ?? role;
}
