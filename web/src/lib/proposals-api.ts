import { api } from "./api";
import type {
  PaginatedResponse,
  PaymentTermType,
  ProjectCategory,
  ProposalDetail,
  ProposalLine,
  ProposalListItem,
  ProposalSectionStatus,
  ProposalStatus,
} from "./types";

export interface ListProposalsParams {
  leadId?: string;
  clientId?: string;
  status?: ProposalStatus;
  category?: ProjectCategory;
  page?: number;
  limit?: number;
  [key: string]: string | number | boolean | undefined | null;
}

export function listProposals(params: ListProposalsParams) {
  return api.get<PaginatedResponse<ProposalListItem>>("/api/proposals", params);
}

export function getProposal(id: string) {
  return api.get<ProposalDetail>(`/api/proposals/${id}`);
}

export interface CreateProposalPayload {
  title: string;
  validUntil?: string;
  eventDate?: string;
  setupDate?: string;
  teardownDate?: string;
}

export function createProposalFromLead(
  leadId: string,
  payload: CreateProposalPayload,
) {
  return api.post<ProposalDetail>(`/api/leads/${leadId}/proposals`, payload);
}

// Nota: estes três endpoints devolvem só a secção alterada (ProposalTechnical /
// ProposalFinancial), não a Proposal completa — depois de gravar, o chamador
// deve voltar a pedir getProposal(id) para ter client/lead/code actualizados.

export function updateProposalTechnical(
  id: string,
  payload: Partial<{
    scopeDescription: string;
    technicalRequirements: string;
    equipmentNotes: string;
    staffNotes: string;
    status: ProposalSectionStatus;
    itemIds: string[];
  }>,
) {
  return api.patch<unknown>(`/api/proposals/${id}/technical`, payload);
}

export function updateProposalFinancial(
  id: string,
  payload: Partial<{
    discountPct: number;
    discountMzn: number;
    taxPct: number;
    paymentTermType: PaymentTermType;
    paymentTermsDescription: string;
    depositPct: number;
    status: ProposalSectionStatus;
  }>,
) {
  return api.patch<unknown>(`/api/proposals/${id}/financial`, payload);
}

export function replaceProposalLines(id: string, lines: ProposalLine[]) {
  return api.put<unknown>(`/api/proposals/${id}/lines`, { lines });
}

// send/reject devolvem o registo Proposal em bruto (sem relações); accept
// devolve { project, proposal }. Nenhum dos três é um ProposalDetail completo —
// o chamador deve voltar a pedir getProposal(id) a seguir.
export function sendProposal(id: string) {
  return api.post<unknown>(`/api/proposals/${id}/send`);
}

export function acceptProposal(id: string) {
  return api.post<unknown>(`/api/proposals/${id}/accept`);
}

export function rejectProposal(id: string, rejectionReasonItemId: string) {
  return api.post<unknown>(`/api/proposals/${id}/reject`, {
    rejectionReasonItemId,
  });
}

export function markProposalExecuting(id: string) {
  return api.post<unknown>(`/api/proposals/${id}/mark-executing`);
}

// ── Documentos ─────────────────────────────────────────────────────────────

export function uploadProposalAttachment(
  id: string,
  file: File,
  displayName?: string,
) {
  const form = new FormData();
  form.set("file", file);
  if (displayName) form.set("displayName", displayName);
  return api.postForm<unknown>(`/api/proposals/${id}/attachments`, form);
}

export function deleteProposalAttachment(id: string, attachmentId: string) {
  return api.delete<unknown>(
    `/api/proposals/${id}/attachments/${attachmentId}`,
  );
}
