import { api } from "./api";

export interface DashboardData {
  kpis: {
    leads: { total: number; newThisMonth: number };
    proposals: {
      total: number;
      acceptanceRate: number;
      pendingCount: number;
      acceptedCount: number;
    };
    projects: {
      total: number;
      active: number;
      totalRevenueMzn: number;
      totalPaidMzn: number;
      totalReceivableMzn: number;
    };
    tasks: {
      total: number;
      overdue: number;
      completionRate: number;
      todo: number;
      inProgress: number;
      done: number;
    };
    clients: { total: number; newThisMonth: number };
    staff: { total: number };
  };
  revenueTrend: {
    month: string;
    label: string;
    totalMzn: number;
    paidMzn: number;
  }[];
  leadsByStatus: { status: string; count: number }[];
  projectsByLifecycle: { status: string; count: number }[];
  proposalsByStatus: { status: string; count: number }[];
  pipeline: {
    leads: number;
    convertedLeads: number;
    proposals: number;
    projects: number;
  };
  topClients: {
    id: string;
    name: string;
    company: string | null;
    totalRevenueMzn: number;
    projectCount: number;
  }[];
  recentLeads: {
    id: string;
    code: string;
    eventName: string;
    clientName: string;
    status: string;
    priority: string;
    createdAt: string;
  }[];
}

export function getDashboardData() {
  return api.get<DashboardData>("/api/analytics/dashboard");
}
