import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function last12MonthKeys(): string[] {
  const keys: string[] = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(monthKey(d));
  }
  return keys;
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getFinanceDashboard() {
    const now = new Date();
    const startOf12MonthsAgo = new Date(
      now.getFullYear(),
      now.getMonth() - 11,
      1,
    );

    const [
      allProjects,
      clientPaymentsMonthly,
      supplierPaymentsMonthly,
      recentClientPayments,
      topDebtProjects,
      supplierExpensesTotal,
    ] = await Promise.all([
      // Todos os projectos com dados financeiros
      this.prisma.project.findMany({
        select: {
          id: true,
          name: true,
          code: true,
          totalValueMzn: true,
          paidAmountMzn: true,
          receivableMzn: true,
          lifecycleStatus: true,
          client: { select: { name: true } },
        },
      }),

      // Pagamentos de clientes nos últimos 12 meses (para tendência mensal)
      this.prisma.clientPayment.findMany({
        where: { paidAt: { gte: startOf12MonthsAgo } },
        select: { amountMzn: true, paidAt: true },
      }),

      // Pagamentos a fornecedores nos últimos 12 meses
      this.prisma.supplierPayment.findMany({
        where: {
          status: 'PAID',
          paidAt: { gte: startOf12MonthsAgo },
        },
        select: { amountMzn: true, paidAt: true },
      }),

      // Últimos 10 pagamentos de clientes
      this.prisma.clientPayment.findMany({
        take: 10,
        orderBy: { paidAt: 'desc' },
        select: {
          id: true,
          amountMzn: true,
          paidAt: true,
          reference: true,
          project: { select: { id: true, name: true, code: true } },
          user: { select: { name: true } },
        },
      }),

      // Top 5 projectos com maior dívida
      this.prisma.project.findMany({
        where: { receivableMzn: { gt: 0 } },
        orderBy: { receivableMzn: 'desc' },
        take: 5,
        select: {
          id: true,
          name: true,
          code: true,
          totalValueMzn: true,
          paidAmountMzn: true,
          receivableMzn: true,
          client: { select: { name: true } },
        },
      }),

      // Total de despesas pagas a fornecedores (todos os tempos)
      this.prisma.supplierPayment.aggregate({
        where: { status: 'PAID' },
        _sum: { amountMzn: true },
      }),
    ]);

    // ── KPIs ─────────────────────────────────────────────────────────────
    const totalRevenueMzn = allProjects.reduce(
      (sum, p) => sum + Number(p.totalValueMzn ?? 0),
      0,
    );
    const totalPaidMzn = allProjects.reduce(
      (sum, p) => sum + Number(p.paidAmountMzn ?? 0),
      0,
    );
    const totalReceivableMzn = allProjects.reduce(
      (sum, p) => sum + Number(p.receivableMzn ?? 0),
      0,
    );
    const totalSupplierExpensesMzn = Number(
      supplierExpensesTotal._sum.amountMzn ?? 0,
    );

    // ── Estado financeiro dos projectos ──────────────────────────────────
    let fullyPaid = 0,
      partiallyPaid = 0,
      unpaid = 0;
    for (const p of allProjects) {
      const paid = Number(p.paidAmountMzn ?? 0);
      const receivable = Number(p.receivableMzn ?? 0);
      if (paid === 0) unpaid++;
      else if (receivable <= 0) fullyPaid++;
      else partiallyPaid++;
    }

    // ── Tendência mensal (últimos 12 meses) ───────────────────────────────
    const months = last12MonthKeys();
    const trend: Record<string, { receivedMzn: number; expensesMzn: number }> =
      {};
    for (const m of months) trend[m] = { receivedMzn: 0, expensesMzn: 0 };

    for (const cp of clientPaymentsMonthly) {
      const key = monthKey(new Date(cp.paidAt));
      if (trend[key]) trend[key].receivedMzn += Number(cp.amountMzn);
    }
    for (const sp of supplierPaymentsMonthly) {
      if (!sp.paidAt) continue;
      const key = monthKey(new Date(sp.paidAt));
      if (trend[key]) trend[key].expensesMzn += Number(sp.amountMzn);
    }

    const monthlyTrend = months.map((m) => ({
      month: m,
      label: new Date(m + '-01').toLocaleDateString('pt-MZ', {
        month: 'short',
        year: '2-digit',
      }),
      receivedMzn: trend[m].receivedMzn,
      expensesMzn: trend[m].expensesMzn,
    }));

    return {
      kpis: {
        totalRevenueMzn,
        totalPaidMzn,
        totalReceivableMzn,
        totalSupplierExpensesMzn,
      },
      projectFinancialStatus: { fullyPaid, partiallyPaid, unpaid },
      monthlyTrend,
      recentPayments: recentClientPayments.map((cp) => ({
        id: cp.id,
        amountMzn: Number(cp.amountMzn),
        paidAt: cp.paidAt.toISOString(),
        reference: cp.reference,
        projectId: cp.project.id,
        projectName: cp.project.name,
        projectCode: cp.project.code,
        registeredBy: cp.user.name,
      })),
      topDebtProjects: topDebtProjects.map((p) => ({
        id: p.id,
        name: p.name,
        code: p.code,
        clientName: p.client?.name ?? null,
        totalValueMzn: Number(p.totalValueMzn ?? 0),
        paidAmountMzn: Number(p.paidAmountMzn ?? 0),
        receivableMzn: Number(p.receivableMzn ?? 0),
      })),
    };
  }

  async getDashboard() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOf12MonthsAgo = new Date(
      now.getFullYear(),
      now.getMonth() - 11,
      1,
    );

    const [
      // Counts
      totalLeads,
      leadsThisMonth,
      leadsByStatus,
      totalClients,
      clientsThisMonth,
      totalProposals,
      proposalsByStatus,
      totalProjects,
      projectsByLifecycle,
      allProjectsFinancial,
      tasksByStatus,
      overdueTasks,
      totalStaff,
      // Revenue trend
      projectsForRevenue,
      // Top clients
      topClientsRaw,
      // Recent leads
      recentLeads,
    ] = await Promise.all([
      this.prisma.lead.count(),
      this.prisma.lead.count({ where: { createdAt: { gte: startOfMonth } } }),
      this.prisma.lead.groupBy({ by: ['status'], _count: true }),
      this.prisma.client.count(),
      this.prisma.client.count({ where: { createdAt: { gte: startOfMonth } } }),
      this.prisma.proposal.count(),
      this.prisma.proposal.groupBy({ by: ['status'], _count: true }),
      this.prisma.project.count(),
      this.prisma.project.groupBy({ by: ['lifecycleStatus'], _count: true }),
      this.prisma.project.findMany({
        select: {
          totalValueMzn: true,
          paidAmountMzn: true,
          receivableMzn: true,
        },
      }),
      this.prisma.task.groupBy({ by: ['status'], _count: true }),
      this.prisma.task.count({
        where: {
          status: { not: 'DONE' },
          dueDate: { lt: now },
        },
      }),
      this.prisma.staff.count({ where: { active: true } }),
      // Projects for revenue trend (last 12 months, use eventStartDate if set, else createdAt)
      this.prisma.project.findMany({
        where: {
          OR: [
            { eventStartDate: { gte: startOf12MonthsAgo } },
            { createdAt: { gte: startOf12MonthsAgo } },
          ],
        },
        select: {
          totalValueMzn: true,
          paidAmountMzn: true,
          eventStartDate: true,
          createdAt: true,
        },
      }),
      // Top 5 clients by revenue
      this.prisma.project.groupBy({
        by: ['clientId'],
        _sum: { totalValueMzn: true },
        _count: { id: true },
        where: { clientId: { not: null } },
        orderBy: { _sum: { totalValueMzn: 'desc' } },
        take: 5,
      }),
      // Recent 5 leads
      this.prisma.lead.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          code: true,
          eventName: true,
          status: true,
          priority: true,
          createdAt: true,
          client: { select: { name: true } },
        },
      }),
    ]);

    // ── KPIs financeiros ─────────────────────────────────────────────
    const totalRevenueMzn = allProjectsFinancial.reduce(
      (sum, p) => sum + Number(p.totalValueMzn ?? 0),
      0,
    );
    const totalPaidMzn = allProjectsFinancial.reduce(
      (sum, p) => sum + Number(p.paidAmountMzn ?? 0),
      0,
    );
    const totalReceivableMzn = allProjectsFinancial.reduce(
      (sum, p) => sum + Number(p.receivableMzn ?? 0),
      0,
    );

    // ── Task stats ────────────────────────────────────────────────────
    const taskMap: Record<string, number> = {};
    for (const g of tasksByStatus) taskMap[g.status] = g._count;
    const totalTasks = Object.values(taskMap).reduce((a, b) => a + b, 0);
    const doneTasks = taskMap['DONE'] ?? 0;
    const completionRate =
      totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    // ── Revenue trend — last 12 months ────────────────────────────────
    const months = last12MonthKeys();
    const revenueByMonth: Record<
      string,
      { totalMzn: number; paidMzn: number }
    > = {};
    for (const m of months) revenueByMonth[m] = { totalMzn: 0, paidMzn: 0 };

    for (const p of projectsForRevenue) {
      const d = p.eventStartDate ?? p.createdAt;
      const key = monthKey(new Date(d));
      if (revenueByMonth[key]) {
        revenueByMonth[key].totalMzn += Number(p.totalValueMzn ?? 0);
        revenueByMonth[key].paidMzn += Number(p.paidAmountMzn ?? 0);
      }
    }

    const revenueTrend = months.map((m) => ({
      month: m,
      label: new Date(m + '-01').toLocaleDateString('pt-MZ', {
        month: 'short',
        year: '2-digit',
      }),
      totalMzn: revenueByMonth[m].totalMzn,
      paidMzn: revenueByMonth[m].paidMzn,
    }));

    // ── Top clients — attach names ─────────────────────────────────────
    const topClientIds = topClientsRaw
      .filter((r) => r.clientId)
      .map((r) => r.clientId as string);
    const topClientDetails = await this.prisma.client.findMany({
      where: { id: { in: topClientIds } },
      select: { id: true, name: true, company: true },
    });
    const clientMap = Object.fromEntries(
      topClientDetails.map((c) => [c.id, c]),
    );

    const topClients = topClientsRaw
      .filter((r) => r.clientId && clientMap[r.clientId])
      .map((r) => ({
        id: r.clientId!,
        name: clientMap[r.clientId!].name,
        company: clientMap[r.clientId!].company,
        totalRevenueMzn: Number(r._sum.totalValueMzn ?? 0),
        projectCount: r._count.id,
      }));

    // ── Proposal acceptance rate ──────────────────────────────────────
    const acceptedProposals =
      proposalsByStatus.find((p) => p.status === 'APROVADA')?._count ?? 0;
    const proposalAcceptanceRate =
      totalProposals > 0
        ? Math.round((acceptedProposals / totalProposals) * 100)
        : 0;

    const pendingProposals =
      (proposalsByStatus.find((p) => p.status === 'ENVIADA')?._count ?? 0) +
      (proposalsByStatus.find((p) => p.status === 'EM_PREPARACAO')?._count ??
        0);

    // ── Pipeline funnel ───────────────────────────────────────────────
    const convertedLeads =
      leadsByStatus.find((l) => l.status === 'CONVERTED')?._count ?? 0;
    const activeProjects =
      projectsByLifecycle.find((p) => p.lifecycleStatus === 'IN_PROGRESS')
        ?._count ?? 0;

    return {
      kpis: {
        leads: { total: totalLeads, newThisMonth: leadsThisMonth },
        proposals: {
          total: totalProposals,
          acceptanceRate: proposalAcceptanceRate,
          pendingCount: pendingProposals,
          acceptedCount: acceptedProposals,
        },
        projects: {
          total: totalProjects,
          active: activeProjects,
          totalRevenueMzn,
          totalPaidMzn,
          totalReceivableMzn,
        },
        tasks: {
          total: totalTasks,
          overdue: overdueTasks,
          completionRate,
          todo: taskMap['TODO'] ?? 0,
          inProgress: taskMap['IN_PROGRESS'] ?? 0,
          done: doneTasks,
        },
        clients: { total: totalClients, newThisMonth: clientsThisMonth },
        staff: { total: totalStaff },
      },
      revenueTrend,
      leadsByStatus: leadsByStatus.map((g) => ({
        status: g.status,
        count: g._count,
      })),
      projectsByLifecycle: projectsByLifecycle.map((g) => ({
        status: g.lifecycleStatus,
        count: g._count,
      })),
      proposalsByStatus: proposalsByStatus.map((g) => ({
        status: g.status,
        count: g._count,
      })),
      pipeline: {
        leads: totalLeads,
        convertedLeads,
        proposals: totalProposals,
        projects: totalProjects,
      },
      topClients,
      recentLeads: recentLeads.map((l) => ({
        id: l.id,
        code: l.code,
        eventName: l.eventName,
        clientName: l.client.name,
        status: l.status,
        priority: l.priority,
        createdAt: l.createdAt.toISOString(),
      })),
    };
  }
}
