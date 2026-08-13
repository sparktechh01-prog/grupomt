export type LeadStatus =
  | "NEW"
  | "QUALIFYING"
  | "NEGOTIATION"
  | "CONVERTED"
  | "LOST"
  | "CANCELLED";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
// Categoria de pedido/proposta/projecto — texto livre (SettingListItem ORDER_CATEGORY)
export type ProjectCategory = string;
// Tipo de evento — texto livre (SettingListItem EVENT_TYPE)
export type EventType = string;
export type LeadSource =
  | "WEBSITE"
  | "REFERRAL"
  | "PHONE"
  | "EMAIL"
  | "SOCIAL"
  | "EVENTO"
  | "OUTRO";
export type ClientKind = "PESSOA_SINGULAR" | "EMPRESA";

export interface ClientSummary {
  id: string;
  clientType?: ClientKind;
  name: string;
  company?: string | null;
  email?: string | null;
}

export interface LeadRequirementItem {
  id: string;
  itemId: string;
  item?: { id: string; label: string };
}

export interface LeadAttachment {
  id: string;
  url: string;
  filename: string;
  displayName?: string | null;
  mimeType?: string | null;
}

export interface UserSummary {
  id: string;
  name: string;
  email?: string;
}

export interface LeadCondition {
  id: string;
  description: string;
  resolved: boolean;
  resolvedAt: string | null;
}

export interface LeadListItem {
  id: string;
  code: string;
  client: ClientSummary;
  owner: UserSummary | null;
  category: ProjectCategory;
  eventName: string;
  status: LeadStatus;
  priority: Priority;
  companyPlannedDate: string | null;
  eventDate: string | null;
  _count: { proposals: number };
}

export interface LeadDetail extends Omit<LeadListItem, "_count"> {
  eventType: EventType | null;
  briefing: string;
  requirements: string | null;
  expectedGuests: number | null;
  venueName: string | null;
  venueAddress: string | null;
  latitude: number | null;
  longitude: number | null;
  eventStartDate: string | null;
  eventEndDate: string | null;
  setupDate: string | null;
  teardownDate: string | null;
  clientRequestedDate: string | null;
  estimatedBudgetMzn: number | null;
  requiredCategories: string[];
  source: LeadSource | null;
  notes: string | null;
  conditions: LeadCondition[];
  requirementItems: LeadRequirementItem[];
  attachments: LeadAttachment[];
  proposals: {
    id: string;
    code: string;
    version: number;
    status: string;
    createdAt: string;
  }[];
  createdAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

// ── Proposals ────────────────────────────────────────────────────────────────

export type ProposalStatus =
  | "NAO_ENVIADA"
  | "EM_PREPARACAO"
  | "ENVIADA"
  | "EM_EXECUCAO"
  | "REVERTIDA"
  | "APROVADA";
export type ProposalSectionStatus = "DRAFT" | "IN_PROGRESS" | "FINALIZED";
export type PaymentTermType =
  | "FULL_UPFRONT"
  | "SPLIT"
  | "ON_DELIVERY"
  | "CUSTOM";

export interface ProposalListItem {
  id: string;
  code: string;
  version: number;
  title: string;
  client: ClientSummary;
  category: ProjectCategory;
  status: ProposalStatus;
  validUntil: string | null;
  financial: { status: ProposalSectionStatus; totalMzn: number } | null;
  technical: { status: ProposalSectionStatus } | null;
  preparedBy: UserSummary | null;
}

export interface ProposalLine {
  id?: string;
  catalogItemId?: string | null;
  description: string;
  quantity: number;
  unit: string;
  unitCostMzn: number;
  unitPriceMzn: number;
  lineTotalMzn?: number;
  marginPct?: number | null;
  sortOrder?: number;
}

export interface ProposalTechnicalItem {
  id: string;
  itemId: string;
  checked: boolean;
  item?: { id: string; label: string };
}

export interface ProposalTechnical {
  status: ProposalSectionStatus;
  scopeDescription: string | null;
  technicalRequirements: string | null;
  equipmentNotes: string | null;
  staffNotes: string | null;
  items: ProposalTechnicalItem[];
}

export interface ProposalFinancial {
  status: ProposalSectionStatus;
  subtotalMzn: number;
  discountPct: number | null;
  discountMzn: number | null;
  taxPct: number | null;
  totalMzn: number;
  marginPct: number | null;
  paymentTermType: PaymentTermType;
  paymentTermsDescription: string | null;
  depositPct: number | null;
  lines: ProposalLine[];
}

export interface ProposalDetail {
  id: string;
  code: string;
  version: number;
  title: string;
  client: ClientSummary;
  lead: { id: string; code: string } | null;
  category: ProjectCategory;
  status: ProposalStatus;
  isLocked: boolean;
  validUntil: string | null;
  eventDate: string | null;
  setupDate: string | null;
  teardownDate: string | null;
  sentAt: string | null;
  respondedAt: string | null;
  rejectionReason: string | null;
  rejectionReasonItemId: string | null;
  preparedBy: UserSummary | null;
  approvedBy: UserSummary | null;
  technical: ProposalTechnical | null;
  financial: ProposalFinancial | null;
  attachments: ProposalAttachment[];
  convertedProjectId: string | null;
  createdAt: string;
}

export interface ProposalAttachment {
  id: string;
  url: string;
  filename: string;
  displayName?: string | null;
  mimeType: string | null;
  createdAt: string;
}

// ── Catalog ──────────────────────────────────────────────────────────────────

export type CatalogItemOwnership = "INTERNAL" | "EXTERNAL";

export interface CatalogItem {
  id: string;
  name: string;
  ownership: CatalogItemOwnership;
  unit: string;
  baseCostMzn: number;
  basePriceMzn: number;
  supplierId: string | null;
}

export interface CatalogListItem {
  id: string;
  code: string | null;
  name: string;
  ownership: "INTERNAL" | "EXTERNAL";
  itemType: "SIMPLE" | "BUNDLE";
  baseCostMzn: number;
  basePriceMzn: number;
  active: boolean;
  supplier: { id: string; name: string } | null;
  _count: { bundleChildren: number };
}

// ── Staff ─────────────────────────────────────────────────────────────────────

export type StaffEmploymentType = "EMPLOYEE" | "FREELANCER";

export interface StaffListItem {
  id: string;
  fullName: string;
  role: string;
  employmentType: StaffEmploymentType;
  dailyCostMzn: number;
  active: boolean;
  availability: string | null;
  user: { id: string; name: string; email: string } | null;
  _count: { teamMemberships: number; allocations: number };
}

// ── Teams ─────────────────────────────────────────────────────────────────────

export interface TeamStaff {
  id: string;
  fullName: string;
  role: string;
  employmentType: StaffEmploymentType;
  dailyCostMzn: number;
}

export interface TeamMemberItem {
  id: string;
  teamId: string;
  staffId: string;
  staff: TeamStaff;
}

export interface TeamListItem {
  id: string;
  name: string;
  createdAt: string;
  members: TeamMemberItem[];
}

// ── Tags ──────────────────────────────────────────────────────────────────────

export interface Tag {
  id: string;
  name: string;
  createdAt: string;
}

// ── Clients list ──────────────────────────────────────────────────────────────

export interface ClientListItem {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  lastContactAt: string | null;
  lowConversionAlert: boolean;
  tags: Array<{ id: string; tag: { id: string; name: string } }>;
  _count: { leads: number; proposals: number; projects: number };
}

// ── Suppliers list ────────────────────────────────────────────────────────────

export interface SupplierListItem {
  id: string;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  subcategories: string[];
  notes: string | null;
  _count: { catalogItems: number; payments: number };
}
