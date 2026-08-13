import { api } from "./api";

export interface ClientPayment {
  id: string;
  projectId: string;
  amountMzn: string;
  paidAt: string;
  reference: string | null;
  notes: string | null;
  documentUrl: string | null;
  documentName: string | null;
  createdAt: string;
  user: { id: string; name: string };
}

export function listClientPayments(projectId: string) {
  return api.get<ClientPayment[]>(`/api/projects/${projectId}/payments`);
}

export function createClientPayment(
  projectId: string,
  data: {
    amountMzn: number;
    paidAt: string;
    reference?: string;
    notes?: string;
  },
  receiptFile?: File,
) {
  const form = new FormData();
  form.set("amountMzn", String(data.amountMzn));
  form.set("paidAt", data.paidAt);
  if (data.reference) form.set("reference", data.reference);
  if (data.notes) form.set("notes", data.notes);
  if (receiptFile) form.set("file", receiptFile);
  return api.postForm<ClientPayment>(
    `/api/projects/${projectId}/payments`,
    form,
  );
}

export function deleteClientPayment(projectId: string, paymentId: string) {
  return api.delete<void>(`/api/projects/${projectId}/payments/${paymentId}`);
}
