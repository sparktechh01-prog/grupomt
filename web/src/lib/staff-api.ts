import { api } from "./api";
import type { PaginatedResponse, StaffListItem, TeamListItem } from "./types";

export function listStaff(params?: {
  search?: string;
  employmentType?: string;
  active?: boolean;
  page?: number;
  limit?: number;
}) {
  return api.get<PaginatedResponse<StaffListItem>>(
    "/api/staff",
    params as Record<string, string | number | boolean | undefined | null>,
  );
}

export function deleteStaff(id: string) {
  return api.delete<void>(`/api/staff/${id}`);
}

export function listTeams() {
  return api.get<TeamListItem[]>("/api/staff/teams");
}

export function deleteTeam(id: string) {
  return api.delete<void>(`/api/staff/teams/${id}`);
}
