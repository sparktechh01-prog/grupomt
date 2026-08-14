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

// Os tipos de permissão por secção (PermissionSection/PermissionLevel/
// UserPermission) saíram com o sistema `UserPermission` do domínio Greenbush.
// Substituto na fase A1: Papel/Permissao/AtribuicaoAcesso, com âmbito e limite
// de aprovação por empresa (Mapa Funcional §3.2/§23).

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

export function listUsers(params?: {
  search?: string;
  role?: UserRole | "";
  status?: UserStatus | "";
  page?: number;
  limit?: number;
}) {
  return api.get<{ data: User[]; total: number; page: number; limit: number }>(
    "/api/v1/users",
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
  return api.post<User>("/api/v1/users", data);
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
  return api.patch<User>(`/api/v1/users/${id}`, data);
}

export function deleteUser(id: string) {
  return api.delete<{ message: string }>(`/api/v1/users/${id}`);
}

export function resetPassword(id: string) {
  return api.post<{ message: string }>(
    `/api/v1/users/${id}/reset-password`,
    {},
  );
}

export function getMe() {
  return api.get<User>("/api/v1/users/me");
}

export function updateMyProfile(data: {
  name?: string;
  phone?: string;
  functionalArea?: string;
  avatarUrl?: string;
}) {
  return api.patch<User>("/api/v1/users/me", data);
}

export function changeMyPassword(data: {
  currentPassword: string;
  newPassword: string;
}) {
  return api.post<{ message: string }>(
    "/api/v1/users/me/change-password",
    data,
  );
}

export function forgotPassword(email: string) {
  return api.post<{ message: string }>("/api/v1/users/forgot-password", {
    email,
  });
}
