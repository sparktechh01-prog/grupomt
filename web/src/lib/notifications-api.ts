import { api } from "./api";

export type NotificationType =
  | "LEAD_ASSIGNED"
  | "PROPOSAL_SENT"
  | "PROPOSAL_ACCEPTED"
  | "PROPOSAL_REJECTED"
  | "TASK_ASSIGNED"
  | "TASK_OVERDUE"
  | "EQUIPMENT_CONFLICT"
  | "PROJECT_DATE_OVERLAP"
  | "GENERIC";

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  readAt: string | null;
  createdAt: string;
}

export function listNotifications(params?: {
  unread?: boolean;
  page?: number;
  limit?: number;
}) {
  return api.get<{
    data: Notification[];
    total: number;
    page: number;
    limit: number;
  }>(
    "/api/v1/notifications",
    params as Record<string, string | number | boolean | undefined>,
  );
}

export function markNotificationRead(id: string) {
  return api.patch<Notification>(`/api/v1/notifications/${id}/read`, {});
}

export function markAllNotificationsRead() {
  return api.patch<{ count: number }>("/api/v1/notifications/read-all", {});
}
