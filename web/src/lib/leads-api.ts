import { api } from "./api";
import type {
  LeadDetail,
  LeadListItem,
  LeadStatus,
  PaginatedResponse,
  Priority,
  ProjectCategory,
} from "./types";

export interface ListLeadsParams {
  status?: LeadStatus;
  priority?: Priority;
  category?: ProjectCategory;
  search?: string;
  page?: number;
  limit?: number;
  [key: string]: string | number | boolean | undefined | null;
}

export function listLeads(params: ListLeadsParams) {
  return api.get<PaginatedResponse<LeadListItem>>("/api/leads", params);
}

export function getLead(id: string) {
  return api.get<LeadDetail>(`/api/leads/${id}`);
}

export interface CreateLeadPayload {
  clientId: string;
  category: ProjectCategory;
  eventName: string;
  eventType?: string;
  briefing: string;
  requirements?: string;
  requirementItemIds?: string[];
  expectedGuests?: number;
  venueName?: string;
  venueAddress?: string;
  eventDate?: string;
  eventStartDate?: string;
  eventEndDate?: string;
  setupDate?: string;
  teardownDate?: string;
  clientRequestedDate?: string;
  companyPlannedDate?: string;
  estimatedBudgetMzn?: number;
  priority?: Priority;
  source?: string;
  ownerId?: string;
  notes?: string;
  conditions?: { description: string }[];
}

export function createLead(payload: CreateLeadPayload) {
  return api.post<LeadDetail>("/api/leads", payload);
}

// Nota: o backend devolve o registo Lead em bruto (sem client/owner/conditions
// incluídos) nestes dois endpoints — não confiar na forma da resposta, voltar
// a pedir getLead(id) se precisar dos dados completos a seguir.
export function updateLead(id: string, payload: Partial<CreateLeadPayload>) {
  return api.patch<unknown>(`/api/leads/${id}`, payload);
}

export function updateLeadStatus(
  id: string,
  status: LeadStatus,
  lostReason?: string,
) {
  return api.patch<unknown>(`/api/leads/${id}/status`, { status, lostReason });
}

// ── Anexos ───────────────────────────────────────────────────────────────────

export function uploadLeadAttachment(
  id: string,
  file: File,
  displayName?: string,
) {
  const form = new FormData();
  form.set("file", file);
  if (displayName) form.set("displayName", displayName);
  return api.postForm<unknown>(`/api/leads/${id}/attachments`, form);
}

export function deleteLeadAttachment(id: string, attachmentId: string) {
  return api.delete<unknown>(`/api/leads/${id}/attachments/${attachmentId}`);
}
