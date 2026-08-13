import { api } from "./api";

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE" | "CANCELLED";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type TaskContextType = "LEAD" | "PROPOSAL" | "PROJECT";

export interface PhotoProof {
  id: string;
  url: string;
  uploadedBy: { id: string; name: string };
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  contextType: TaskContextType;
  contextId: string;
  status: TaskStatus;
  priority: Priority;
  dueDate: string | null;
  requiresPhotoProof: boolean;
  completedAt: string | null;
  assignee: { id: string; name: string; email: string } | null;
  photoProofs?: PhotoProof[];
  _count?: { photoProofs: number };
  createdAt: string;
}

export function listTasks(params?: {
  contextType?: TaskContextType;
  contextId?: string;
  assigneeId?: string;
  status?: TaskStatus;
  priority?: Priority;
  overdue?: boolean;
  page?: number;
  limit?: number;
}) {
  return api.get<{ data: Task[]; total: number; page: number; limit: number }>(
    "/api/tasks",
    params as Record<string, string | number | boolean | undefined | null>,
  );
}

export function createTask(data: {
  title: string;
  description?: string;
  contextType: TaskContextType;
  contextId: string;
  assigneeId?: string;
  dueDate?: string;
  priority?: Priority;
  requiresPhotoProof?: boolean;
}) {
  return api.post<Task>("/api/tasks", data);
}

export function updateTaskStatus(id: string, status: TaskStatus) {
  return api.patch<Task>(`/api/tasks/${id}/status`, { status });
}

export function getTask(id: string) {
  return api.get<Task>(`/api/tasks/${id}`);
}

export function updateTask(
  id: string,
  data: {
    title?: string;
    description?: string | null;
    assigneeId?: string | null;
    dueDate?: string | null;
    priority?: Priority;
    requiresPhotoProof?: boolean;
  },
) {
  return api.patch<Task>(`/api/tasks/${id}`, data);
}

export function deleteTask(id: string) {
  return api.delete<void>(`/api/tasks/${id}`);
}

export interface BulkTaskItem {
  title: string;
  assigneeId?: string;
  dueDate?: string;
  priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  requiresPhotoProof?: boolean;
}

export function createTasksBulk(contextId: string, tasks: BulkTaskItem[]) {
  return api.post<Task[]>("/api/tasks/bulk", {
    contextType: "PROJECT",
    contextId,
    tasks,
  });
}

export function addPhotoProof(id: string, url: string) {
  return api.post<PhotoProof>(`/api/tasks/${id}/photo-proofs`, { url });
}

export function tasksPdfUrl(contextId: string) {
  return `/api/tasks/pdf?contextType=PROJECT&contextId=${contextId}`;
}
