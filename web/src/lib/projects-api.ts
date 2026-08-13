import { api } from "./api";
import type { ProjectStatus } from "./project-status";

export type ProjectLifecycleStatus = ProjectStatus;
export type ProjectCategory = "EVENTO" | "BRANDING";

export interface ProjectDocument {
  id: string;
  url: string;
  name: string;
  mimeType: string | null;
  category: string | null;
  createdAt: string;
}

export const PROJECT_MANAGER_ROLE_LABEL = "Gestor de Projecto";
export const PROJECT_TEAM_ROLE_OPTIONS = [
  PROJECT_MANAGER_ROLE_LABEL,
  "Gestor Financeiro",
  "Gestor Operacional",
  "Consultor",
  "Membro da Equipa",
] as const;

export interface ProjectTeamMember {
  id: string;
  userId: string;
  roleOnProject: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  createdAt: string;
}

export interface AssignableUser {
  id: string;
  name: string;
  email: string;
  role: string;
  functionalArea: string | null;
  phone: string | null;
}

export interface ProjectListItem {
  id: string;
  code: string;
  name: string;
  category: ProjectCategory;
  lifecycleStatus: ProjectLifecycleStatus;
  client: { id: string; name: string; company: string | null } | null;
  supervisor: { id: string; name: string } | null;
  location: string | null;
  setupStartDate: string | null;
  setupEndDate: string | null;
  eventStartDate: string | null;
  eventEndDate: string | null;
  teardownStartDate: string | null;
  teardownEndDate: string | null;
  totalValueMzn: string | null;
  progressPct: number;
  _count: { team: number };
  createdAt: string;
}

// Alias kept for backwards compatibility with calendar and tasks pages
export type CalendarProject = ProjectListItem;

export interface ProjectDetail {
  id: string;
  code: string;
  name: string;
  category: ProjectCategory;
  lifecycleStatus: ProjectLifecycleStatus;
  client: {
    id: string;
    name: string;
    company: string | null;
    email: string;
    phone: string | null;
  } | null;
  supervisor: { id: string; name: string; email: string } | null;
  description: string | null;
  location: string | null;
  setupStartDate: string | null;
  setupEndDate: string | null;
  eventStartDate: string | null;
  eventEndDate: string | null;
  teardownStartDate: string | null;
  teardownEndDate: string | null;
  totalValueMzn: string | null;
  paidAmountMzn: string;
  receivableMzn: string | null;
  estimatedCostMzn: string | null;
  progressPct: number;
  proposal: { id: string; code: string; leadId: string | null } | null;
  team: ProjectTeamMember[];
  documents: ProjectDocument[];
  createdAt: string;
  updatedAt: string;
}

export {
  PROJECT_STATUS_COLOR as LIFECYCLE_COLOR,
  PROJECT_STATUS_LABEL as LIFECYCLE_LABEL,
} from "./project-status";

export function updateProjectStatus(
  id: string,
  value: ProjectStatus,
  note?: string,
) {
  return api.patch<ProjectDetail>(`/api/projects/${id}/status`, {
    value,
    note,
  });
}

export function listProjects(
  params?: Record<string, string | number | boolean | undefined | null>,
) {
  return api.get<{
    data: ProjectListItem[];
    total: number;
    page: number;
    limit: number;
  }>("/api/projects", params);
}

export function getProject(id: string) {
  return api.get<ProjectDetail>(`/api/projects/${id}`);
}

export function listAssignableUsers(projectId: string) {
  return api.get<AssignableUser[]>(
    `/api/projects/${projectId}/assignable-users`,
  );
}

export function addTeamMember(projectId: string, userId: string) {
  return api.post<ProjectTeamMember>(`/api/projects/${projectId}/team`, {
    userId,
  });
}

export function removeTeamMember(projectId: string, userId: string) {
  return api.delete<void>(`/api/projects/${projectId}/team/${userId}`);
}

export function updateTeamMemberRole(
  projectId: string,
  userId: string,
  roleOnProject: string | null,
) {
  return api.patch<ProjectTeamMember>(
    `/api/projects/${projectId}/team/${userId}`,
    { roleOnProject },
  );
}

export function addProjectDocument(
  projectId: string,
  file: File,
  category?: string,
) {
  const form = new FormData();
  form.set("file", file);
  if (category) form.set("category", category);
  return api.postForm<ProjectDocument>(
    `/api/projects/${projectId}/documents`,
    form,
  );
}

export interface ProjectStaffEntry {
  id: string;
  allocatedDays: string;
  roleOnProject: string | null;
  createdAt: string;
  staff: {
    id: string;
    fullName: string;
    role: string;
    active: boolean;
    userId: string | null;
    user: { id: string; name: string; email: string } | null;
  };
}

export function addTeamToProject(projectId: string, teamId: string) {
  return api.post<{ added: number; teamName: string }>(
    `/api/projects/${projectId}/team/from-team`,
    { teamId },
  );
}

export function listProjectStaff(projectId: string) {
  return api.get<ProjectStaffEntry[]>(`/api/projects/${projectId}/staff`);
}

export function removeProjectDocument(projectId: string, documentId: string) {
  return api.delete<void>(`/api/projects/${projectId}/documents/${documentId}`);
}
