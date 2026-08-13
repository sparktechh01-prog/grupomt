import { api } from "./api";

export type UserRole =
  | "SUPER_ADMIN"
  | "DIRECTOR"
  | "SALES_MANAGER"
  | "FINANCE_MANAGER"
  | "OPS_MANAGER"
  | "PROJECT_MANAGER"
  | "HR_MANAGER"
  | "AUDITOR"
  | "CLIENT";

export type UserStatus = "ACTIVE" | "PENDING" | "SUSPENDED";

export type PermissionSection =
  | "LEADS"
  | "PROPOSALS"
  | "PROJECTS"
  | "TASKS"
  | "CATALOG"
  | "SUPPLIERS"
  | "STAFF"
  | "FINANCE_DASHBOARD"
  | "CRM"
  | "ACCESS_CONTROL"
  | "HR_ATTENDANCE"
  | "CALENDAR"
  | "CLIENT_PORTAL"
  | "SETTINGS";

export type PermissionLevel = "VIEW" | "EDIT";

export interface UserPermission {
  id: string;
  userId: string;
  section: PermissionSection;
  level: PermissionLevel;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  phone: string | null;
  functionalArea: string | null;
  avatarUrl: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export const ROLE_LABEL: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin",
  DIRECTOR: "Director",
  SALES_MANAGER: "Gestor de Vendas",
  FINANCE_MANAGER: "Gestor Financeiro",
  OPS_MANAGER: "Gestor de Operações",
  PROJECT_MANAGER: "Gestor de Projecto",
  HR_MANAGER: "Gestão de RH",
  AUDITOR: "Auditor",
  CLIENT: "Cliente",
};

export const STATUS_COLOR: Record<UserStatus, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-600",
  PENDING: "bg-yellow-50 text-yellow-600",
  SUSPENDED: "bg-red-50 text-red-500",
};

export const STATUS_LABEL: Record<UserStatus, string> = {
  ACTIVE: "Activo",
  PENDING: "Pendente",
  SUSPENDED: "Suspenso",
};

export const SECTION_LABEL: Record<PermissionSection, string> = {
  LEADS: "Pedidos",
  PROPOSALS: "Propostas",
  PROJECTS: "Projetos",
  TASKS: "Tarefas",
  CATALOG: "Catálogo",
  SUPPLIERS: "Fornecedores",
  STAFF: "Staff",
  FINANCE_DASHBOARD: "Financeiro",
  CRM: "Clientes",
  ACCESS_CONTROL: "Acessos",
  HR_ATTENDANCE: "Assiduidade",
  CALENDAR: "Calendário",
  CLIENT_PORTAL: "Portal Cliente",
  SETTINGS: "Definições",
};

export const ALL_SECTIONS = Object.keys(SECTION_LABEL) as PermissionSection[];

export function listUsers(params?: {
  search?: string;
  role?: UserRole | "";
  status?: UserStatus | "";
  page?: number;
  limit?: number;
}) {
  return api.get<{ data: User[]; total: number; page: number; limit: number }>(
    "/api/users",
    params as Record<string, string | number | undefined>,
  );
}

export function createUser(data: {
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  functionalArea?: string;
}) {
  return api.post<User>("/api/users", data);
}

export function updateUser(
  id: string,
  data: Partial<{
    name: string;
    role: UserRole;
    status: UserStatus;
    phone: string | null;
    functionalArea: string | null;
  }>,
) {
  return api.patch<User>(`/api/users/${id}`, data);
}

export function deleteUser(id: string) {
  return api.delete<{ message: string }>(`/api/users/${id}`);
}

export function resetPassword(id: string) {
  return api.post<{ message: string }>(`/api/users/${id}/reset-password`, {});
}

export function getMe() {
  return api.get<User>("/api/users/me");
}

export function updateMyProfile(data: {
  name?: string;
  phone?: string;
  functionalArea?: string;
  avatarUrl?: string;
}) {
  return api.patch<User>("/api/users/me", data);
}

export function changeMyPassword(data: {
  currentPassword: string;
  newPassword: string;
}) {
  return api.post<{ message: string }>("/api/users/me/change-password", data);
}

export function getMyPermissions() {
  return api.get<UserPermission[]>("/api/users/me/permissions");
}

export function forgotPassword(email: string) {
  return api.post<{ message: string }>("/api/users/forgot-password", { email });
}

export function getUserPermissions(id: string) {
  return api.get<UserPermission[]>(`/api/users/${id}/permissions`);
}

export function setUserPermissions(
  id: string,
  permissions: { section: PermissionSection; level: PermissionLevel }[],
) {
  return api.put<UserPermission[]>(`/api/users/${id}/permissions`, {
    permissions,
  });
}
