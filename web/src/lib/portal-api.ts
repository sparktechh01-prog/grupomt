import { api } from "./api";
import {
  PROJECT_STATUS_COLOR,
  PROJECT_STATUS_LABEL,
  type ProjectStatus,
} from "./project-status";

export type ProjectCategory = "EVENTO" | "BRANDING";
export type InvoiceDocType = "INVOICE" | "RECEIPT";

// Re-exportado com o nome usado nas páginas do portal — o mesmo estado e as
// mesmas etiquetas/cores do admin (ver web/src/lib/project-status.ts).
export const EXTERNAL_STATUS_LABEL = PROJECT_STATUS_LABEL;
export const EXTERNAL_STATUS_COLOR = PROJECT_STATUS_COLOR;

export const CATEGORY_LABEL: Record<ProjectCategory, string> = {
  EVENTO: "Evento",
  BRANDING: "Branding",
};

export const INVOICE_TYPE_LABEL: Record<InvoiceDocType, string> = {
  INVOICE: "Factura",
  RECEIPT: "Recibo",
};

export interface PortalProfile {
  id: string;
  name: string;
  company: string | null;
  nuit: string | null;
  email: string;
  phone: string | null;
  userId: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
    mustChangePassword?: boolean;
  } | null;
}

export interface PortalProject {
  id: string;
  code: string;
  name: string;
  category: ProjectCategory;
  lifecycleStatus: ProjectStatus;
  location: string | null;
  eventStartDate: string | null;
  eventEndDate: string | null;
  photoUrl: string | null;
  description: string | null;
  progressPct: number | string | null;
}

export interface PortalInvoice {
  id: string;
  projectId: string;
  clientId: string;
  type: InvoiceDocType;
  fileUrl: string;
  amountMzn: string | number | null;
  issuedAt: string | null;
  createdAt: string;
  project: { id: string; code: string; name: string };
  client: { id: string; name: string };
}

export interface PortalPayment {
  id: string;
  projectId: string;
  amountMzn: string | number;
  paidAt: string;
  reference: string | null;
  notes: string | null;
  proofUrl: string | null;
  proofFilename: string | null;
  createdAt: string;
  project: { id: string; code: string; name: string };
}

export interface PortalDocument {
  id: string;
  projectId: string;
  url: string;
  name: string;
  mimeType: string | null;
  createdAt: string;
  project: { id: string; code: string; name: string };
}

export interface PortalFormResponse {
  id: string;
  formId: string;
  clientId: string;
  projectId: string | null;
  data: Record<string, unknown>;
  submittedAt: string;
  form: { id: string; name: string };
  client: { id: string; name: string };
  project: { id: string; code: string; name: string } | null;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export function getMyProfile() {
  return api.get<PortalProfile>("/api/portal/me");
}

export function getMyProjects() {
  return api.get<PortalProject[]>("/api/portal/projects");
}

export function getMyInvoices(query?: {
  projectId?: string;
  type?: InvoiceDocType;
  page?: number;
  limit?: number;
}) {
  return api.get<PaginatedResult<PortalInvoice>>("/api/portal/invoices", query);
}

export function getMyPayments(query?: { projectId?: string }) {
  return api.get<PortalPayment[]>("/api/portal/payments", query);
}

export function getMyDocuments(query?: { projectId?: string }) {
  return api.get<PortalDocument[]>("/api/portal/documents", query);
}

export function getMyFormResponses(query?: {
  formId?: string;
  projectId?: string;
  page?: number;
  limit?: number;
}) {
  return api.get<PaginatedResult<PortalFormResponse>>(
    "/api/portal/form-responses",
    query,
  );
}

export function submitFormResponse(dto: {
  formId: string;
  projectId?: string;
  data: Record<string, unknown>;
}) {
  return api.post<PortalFormResponse>("/api/portal/form-responses", dto);
}
