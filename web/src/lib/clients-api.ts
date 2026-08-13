import { api } from "./api";
import type {
  ClientKind,
  ClientListItem,
  ClientSummary,
  PaginatedResponse,
} from "./types";

export function listClients(search?: string, limit = 20) {
  return api.get<PaginatedResponse<ClientSummary>>("/api/clients", {
    search,
    limit,
  });
}

export interface CreateClientPayload {
  clientType: ClientKind;
  name: string;
  company?: string;
  nuit?: string;
  email: string;
  phone?: string;
}

export function createClient(payload: CreateClientPayload) {
  return api.post<ClientSummary>("/api/clients", payload);
}

export function listClientsPage(params?: {
  search?: string;
  lowConversionAlert?: boolean;
  page?: number;
  limit?: number;
}) {
  return api.get<PaginatedResponse<ClientListItem>>(
    "/api/clients",
    params as Record<string, string | number | boolean | undefined | null>,
  );
}

export function deleteClient(id: string) {
  return api.delete<void>(`/api/clients/${id}`);
}
