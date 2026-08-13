import { api } from "./api";

export type AttendanceStatus =
  | "PRESENT"
  | "ABSENT_JUSTIFIED"
  | "ABSENT_UNJUSTIFIED"
  | "LATE"
  | "DAY_OFF"
  | "VACATION";

export interface AttendanceRecord {
  id: string;
  staffId: string;
  date: string; // ISO datetime from API, e.g. "2026-07-01T00:00:00.000Z"
  status: AttendanceStatus;
  isWeekend: boolean;
  overtimeHours: string | null; // Decimal serialized as string
  notes: string | null;
  justificationDocUrl: string | null;
  justificationDocName: string | null;
  project: { id: string; code: string; name: string } | null;
}

export interface AttendanceSheet {
  id: string;
  staffId: string;
  year: number;
  month: number;
  fileUrl: string;
  fileName: string;
  mimeType: string | null;
  uploadedBy: { id: string; name: string } | null;
  createdAt: string;
}

export function listAttendance(params: {
  staffId?: string;
  from?: string;
  to?: string;
  limit?: number;
}) {
  return api.get<{ data: AttendanceRecord[]; total: number }>(
    "/api/attendance",
    params as Record<string, string | number | undefined | null>,
  );
}

export function createAttendance(
  data: {
    staffId: string;
    date: string;
    status: AttendanceStatus;
    isWeekend?: boolean;
    overtimeHours?: number;
    notes?: string;
    justificationDocName?: string;
  },
  justificationDoc?: File,
) {
  const form = new FormData();
  Object.entries(data).forEach(([k, v]) => {
    if (v !== undefined && v !== null) form.append(k, String(v));
  });
  if (justificationDoc) form.append("justificationDoc", justificationDoc);
  return api.postForm<AttendanceRecord>("/api/attendance", form);
}

export function updateAttendanceWithDoc(
  id: string,
  data: {
    status?: AttendanceStatus;
    overtimeHours?: number | null;
    notes?: string | null;
    justificationDocName?: string;
  },
  justificationDoc?: File,
) {
  const form = new FormData();
  Object.entries(data).forEach(([k, v]) => {
    if (v !== undefined && v !== null) form.append(k, String(v));
  });
  if (justificationDoc) form.append("justificationDoc", justificationDoc);
  return fetch(`/api/attendance/${id}`, {
    method: "PATCH",
    credentials: "include",
    body: form,
  }).then(async (res) => {
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(
        (err as { message?: string }).message ?? "Erro ao actualizar registo.",
      );
    }
    return res.json() as Promise<AttendanceRecord>;
  });
}

// ── Folhas de presença ────────────────────────────────────────────────────

export function listAttendanceSheets(
  staffId: string,
  year?: number,
  month?: number,
) {
  return api.get<AttendanceSheet[]>("/api/attendance/sheets", {
    staffId,
    ...(year !== undefined && { year }),
    ...(month !== undefined && { month }),
  } as Record<string, string | number>);
}

export function uploadAttendanceSheet(
  staffId: string,
  year: number,
  month: number,
  file: File,
  displayName?: string,
) {
  const form = new FormData();
  form.append("staffId", staffId);
  form.append("year", String(year));
  form.append("month", String(month));
  form.append("file", file);
  if (displayName?.trim()) form.append("displayName", displayName.trim());
  return api.postForm<AttendanceSheet>("/api/attendance/sheets", form);
}

export function renameAttendanceSheet(sheetId: string, fileName: string) {
  return api.patch<AttendanceSheet>(`/api/attendance/sheets/${sheetId}`, {
    fileName,
  });
}

export function deleteAttendanceSheet(sheetId: string) {
  return api.delete<void>(`/api/attendance/sheets/${sheetId}`);
}
