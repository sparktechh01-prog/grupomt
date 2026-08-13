import { api } from "./api";

export interface FinanceKpis {
  totalRevenueMzn: number;
  totalPaidMzn: number;
  totalReceivableMzn: number;
  totalSupplierExpensesMzn: number;
}

export interface MonthlyTrendPoint {
  month: string;
  label: string;
  receivedMzn: number;
  expensesMzn: number;
}

export interface ProjectFinancialStatus {
  fullyPaid: number;
  partiallyPaid: number;
  unpaid: number;
}

export interface RecentPayment {
  id: string;
  amountMzn: number;
  paidAt: string;
  reference: string | null;
  projectId: string;
  projectName: string;
  projectCode: string;
  registeredBy: string;
}

export interface DebtProject {
  id: string;
  name: string;
  code: string;
  clientName: string | null;
  totalValueMzn: number;
  paidAmountMzn: number;
  receivableMzn: number;
}

export interface FinanceDashboard {
  kpis: FinanceKpis;
  projectFinancialStatus: ProjectFinancialStatus;
  monthlyTrend: MonthlyTrendPoint[];
  recentPayments: RecentPayment[];
  topDebtProjects: DebtProject[];
}

export function getFinanceDashboard() {
  return api.get<FinanceDashboard>("/api/analytics/finance");
}
