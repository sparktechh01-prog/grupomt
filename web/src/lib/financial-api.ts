import { api } from "./api";

export type FinancialEntryStatus = "PENDENTE" | "PARCIAL" | "PAGO" | "ATRASADO";

export interface FinancialEntryAttachment {
  id: string;
  url: string;
  filename: string;
  displayName?: string | null;
  mimeType?: string | null;
}

export interface FinancialEntry {
  id: string;
  projectId: string;
  supplierName: string;
  description: string | null;
  documentName: string | null;
  invoiceNumber: string | null;
  receiptUrl: string | null;
  receiptFilename: string | null;
  proofUrl: string | null;
  proofFilename: string | null;
  expectedAmountMzn: number;
  paidAmountMzn: number;
  openBalanceMzn: number;
  extraExpensesMzn: number | null;
  status: FinancialEntryStatus;
  notes: string | null;
  attachments: FinancialEntryAttachment[];
  createdAt: string;
}

export interface FinancialSummary {
  totalExpected: number;
  totalPaid: number;
  totalExtraExpenses: number;
  totalOpenBalance: number;
  bySupplier: {
    supplierName: string;
    expectedAmountMzn: number;
    paidAmountMzn: number;
  }[];
  byStatus: { status: FinancialEntryStatus; count: number; totalMzn: number }[];
}

export interface CreateFinancialEntryPayload {
  supplierName: string;
  description?: string;
  documentName?: string;
  invoiceNumber?: string;
  expectedAmountMzn: number;
  paidAmountMzn?: number;
  extraExpensesMzn?: number;
  status?: FinancialEntryStatus;
  notes?: string;
}

export function listFinancialEntries(projectId: string) {
  return api.get<FinancialEntry[]>(`/api/projects/${projectId}/financial`);
}

export function getFinancialSummary(projectId: string) {
  return api.get<FinancialSummary>(
    `/api/projects/${projectId}/financial/summary`,
  );
}

export function getMissingRequiredDocuments(projectId: string) {
  return api.get<{ id: string; label: string }[]>(
    `/api/projects/${projectId}/financial/missing-documents`,
  );
}

export function createFinancialEntry(
  projectId: string,
  payload: CreateFinancialEntryPayload,
) {
  return api.post<FinancialEntry>(
    `/api/projects/${projectId}/financial`,
    payload,
  );
}

export function updateFinancialEntry(
  projectId: string,
  id: string,
  payload: Partial<CreateFinancialEntryPayload>,
) {
  return api.patch<FinancialEntry>(
    `/api/projects/${projectId}/financial/${id}`,
    payload,
  );
}

export function deleteFinancialEntry(projectId: string, id: string) {
  return api.delete<void>(`/api/projects/${projectId}/financial/${id}`);
}

export function uploadFinancialEntryAttachment(
  projectId: string,
  id: string,
  file: File,
  displayName?: string,
) {
  const form = new FormData();
  form.set("file", file);
  if (displayName) form.set("displayName", displayName);
  return api.postForm<FinancialEntryAttachment>(
    `/api/projects/${projectId}/financial/${id}/attachments`,
    form,
  );
}

export function deleteFinancialEntryAttachment(
  projectId: string,
  id: string,
  attachmentId: string,
) {
  return api.delete<void>(
    `/api/projects/${projectId}/financial/${id}/attachments/${attachmentId}`,
  );
}
