import { PrismaClient } from '../src/generated/prisma/client';
import { hashPassword } from 'better-auth/crypto';

// ── helpers ───────────────────────────────────────────────────────────────────

/** Data absoluta relativa a hoje: daysOffset = -30 → há 30 dias. */
function daysAgo(daysOffset: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(10, 0, 0, 0);
  return d;
}

/** Primeiro dia do mês relativo: monthOffset = -1 → início do mês passado. */
function startOfMonth(monthOffset: number): Date {
  const d = new Date();
  d.setMonth(d.getMonth() + monthOffset, 1);
  d.setHours(8, 0, 0, 0);
  return d;
}

// ── main ──────────────────────────────────────────────────────────────────────

export async function seedComplete(prisma: PrismaClient): Promise<void> {
  console.info('[seed-complete] A limpar tabelas...');

  await prisma.session.deleteMany({});
  await prisma.account.deleteMany({});
  await prisma.userPermission.deleteMany({});
  await prisma.auditLog.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.clientTag.deleteMany({});
  await prisma.projectTag.deleteMany({});
  await prisma.futureBriefing.deleteMany({});
  await prisma.communicationLog.deleteMany({});
  await prisma.leadCondition.deleteMany({});
  await prisma.leadAttachment.deleteMany({});
  await prisma.proposalLine.deleteMany({});
  await prisma.proposalTechnical.deleteMany({});
  await prisma.proposalFinancial.deleteMany({});
  await prisma.proposal.deleteMany({});
  await prisma.lead.deleteMany({});
  await prisma.equipmentAllocation.deleteMany({});
  await prisma.supplierPayment.deleteMany({});
  await prisma.staffAllocation.deleteMany({});
  await prisma.attendance.deleteMany({});
  await prisma.photoProof.deleteMany({});
  await prisma.task.deleteMany({});
  await prisma.teamMember.deleteMany({});
  await prisma.team.deleteMany({});
  await prisma.bundleItem.deleteMany({});
  await prisma.catalogItem.deleteMany({});
  await prisma.supplier.deleteMany({});
  await prisma.checklistTemplateItem.deleteMany({});
  await prisma.checklistTemplate.deleteMany({});
  await prisma.formResponse.deleteMany({});
  await prisma.invoice.deleteMany({});
  await prisma.dynamicForm.deleteMany({});
  await prisma.projectStatusHistory.deleteMany({});
  await prisma.projectTeam.deleteMany({});
  await prisma.projectDocument.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.client.deleteMany({});
  await prisma.staff.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.tag.deleteMany({});
  await prisma.companySettings.deleteMany({});
  await prisma.importantDate.deleteMany({});
  await prisma.verification.deleteMany({});

  console.info('[seed-complete] Tabelas limpas. A criar dados...');

  // ── 1. Configurações da empresa ────────────────────────────────────────────

  await prisma.companySettings.create({
    data: {
      lowConversionThreshold: 3,
      preproductionMealCostPerDayMzn: 500,
      preproductionTransportCostPerDayMzn: 1000,
    },
  });

  await prisma.importantDate.createMany({
    data: [
      { name: 'Dia da Independência', date: new Date('2026-06-25'), recurring: true, visibleToClients: true },
      { name: 'Dia da Paz',           date: new Date('2026-10-04'), recurring: true, visibleToClients: true },
      { name: 'Natal',                date: new Date('2026-12-25'), recurring: true, visibleToClients: true },
    ],
  });

  // ── 2. Utilizadores ────────────────────────────────────────────────────────

  console.info('   -> Utilizadores...');
  const hash = await hashPassword('ChangeMe123!');

  const usersData = [
    { name: 'Super Admin',       email: process.env.SEED_SUPER_ADMIN_EMAIL || 'admin@gb.co.mz', role: 'SUPER_ADMIN',     status: 'ACTIVE'    },
    { name: 'Director Geral',    email: 'director@gb.co.mz',  role: 'DIRECTOR',         status: 'ACTIVE'    },
    { name: 'Carlos Matias',     email: 'sales@gb.co.mz',     role: 'SALES_MANAGER',    status: 'ACTIVE'    },
    { name: 'Fernanda Nhaca',    email: 'finance@gb.co.mz',   role: 'FINANCE_MANAGER',  status: 'ACTIVE'    },
    { name: 'Américo Guambe',    email: 'ops@gb.co.mz',       role: 'OPS_MANAGER',      status: 'ACTIVE'    },
    { name: 'Maria José Chapo',  email: 'pm1@gb.co.mz',       role: 'PROJECT_MANAGER',  status: 'ACTIVE'    },
    { name: 'Hélder Zunguze',    email: 'pm2@gb.co.mz',       role: 'PROJECT_MANAGER',  status: 'ACTIVE'    },
    { name: 'Sandra Macuácua',   email: 'hr@gb.co.mz',        role: 'HR_MANAGER',       status: 'ACTIVE'    },
    { name: 'Paulo Cossa',       email: 'auditor@gb.co.mz',   role: 'AUDITOR',          status: 'ACTIVE'    },
    { name: 'Ana Paula Vieira',  email: 'client1@gb.co.mz',   role: 'CLIENT',           status: 'ACTIVE'    },
    { name: 'Roberto Manhiça',   email: 'client2@gb.co.mz',   role: 'CLIENT',           status: 'ACTIVE'    },
    { name: 'Isabel Mutemba',    email: 'client3@gb.co.mz',   role: 'CLIENT',           status: 'ACTIVE'    },
    { name: 'Utilizador Pendente',email: 'pending@gb.co.mz',  role: 'PROJECT_MANAGER',  status: 'PENDING'   },
  ];

  const U: Record<string, any> = {};
  for (const u of usersData) {
    const user = await prisma.user.create({
      data: { name: u.name, email: u.email, emailVerified: true, role: u.role as any, status: u.status as any, mustChangePassword: false },
    });
    await prisma.account.create({
      data: { userId: user.id, accountId: u.email, providerId: 'credential', password: hash },
    });
    U[u.email] = user;
  }

  // Permissões do Director
  const sections = ['LEADS','PROPOSALS','PROJECTS','TASKS','CATALOG','SUPPLIERS','STAFF','FINANCE_DASHBOARD','CRM','ACCESS_CONTROL','HR_ATTENDANCE','CALENDAR','CLIENT_PORTAL','SETTINGS'] as const;
  for (const s of sections) await prisma.userPermission.create({ data: { userId: U['director@gb.co.mz'].id, section: s, level: 'EDIT' } });
  await prisma.userPermission.createMany({ data: [
    { userId: U['sales@gb.co.mz'].id, section: 'LEADS',     level: 'EDIT' },
    { userId: U['sales@gb.co.mz'].id, section: 'PROPOSALS', level: 'EDIT' },
    { userId: U['sales@gb.co.mz'].id, section: 'CRM',       level: 'EDIT' },
    { userId: U['sales@gb.co.mz'].id, section: 'PROJECTS',  level: 'VIEW' },
    { userId: U['finance@gb.co.mz'].id, section: 'FINANCE_DASHBOARD', level: 'EDIT' },
    { userId: U['finance@gb.co.mz'].id, section: 'PROJECTS', level: 'VIEW' },
  ]});

  // ── 3. Tags ────────────────────────────────────────────────────────────────

  const tCorporate = await prisma.tag.create({ data: { name: 'Corporate'  } });
  const tPremium   = await prisma.tag.create({ data: { name: 'Premium'    } });
  const tBranding  = await prisma.tag.create({ data: { name: 'Branding'   } });
  const tUrgente   = await prisma.tag.create({ data: { name: 'Urgente'    } });
  const tGoverno   = await prisma.tag.create({ data: { name: 'Governo'    } });
  const tPublic    = await prisma.tag.create({ data: { name: 'Público'    } });

  // ── 4. Clientes ───────────────────────────────────────────────────────────

  console.info('   -> Clientes...');
  const cSparktech = await prisma.client.create({ data: {
    name: 'Sparktech Limitada', company: 'Sparktech', nuit: '400123456',
    email: 'geral@sparktech.co.mz', phone: '+258841112222',
    userId: U['client1@gb.co.mz'].id, notes: 'Cliente premium de tecnologia.',
  }});
  const cGreenbush = await prisma.client.create({ data: {
    name: 'Greenbush Corporation', company: 'Greenbush', nuit: '400987654',
    email: 'events@greenbush.co.mz', phone: '+258823334444',
    userId: U['client2@gb.co.mz'].id, notes: 'Cliente regular para eventos e branding.',
  }});
  const cFIMOZA = await prisma.client.create({ data: {
    name: 'FIMoZA — Festival Internacional de Maputo', company: 'FIMoZA',
    email: 'producao@fimoza.co.mz', phone: '+258844445555',
    notes: 'Festival anual de artes.',
  }});
  const cBACI = await prisma.client.create({ data: {
    name: 'Banco de Apoio ao Comércio e Indústria', company: 'BACI',
    email: 'eventos@baci.co.mz', phone: '+258821116666',
    notes: 'Eventos corporativos bancários.',
  }});
  const cMCel = await prisma.client.create({ data: {
    name: 'MCel Telecomunicações', company: 'MCel',
    email: 'marketing@mcel.co.mz', phone: '+258822227777',
    userId: U['client3@gb.co.mz'].id, notes: 'Lançamentos de produtos e activações.',
  }});
  const cMinEd = await prisma.client.create({ data: {
    name: 'Ministério da Educação', company: 'MINED',
    email: 'eventos@mined.gov.mz', phone: '+258821001001',
    notes: 'Eventos governamentais.',
  }});
  const cManuel = await prisma.client.create({ data: {
    name: 'Manuel de Sousa', company: 'Individual',
    email: 'manuel.sousa@gmail.com', phone: '+258857778888',
  }});
  const cAmina = await prisma.client.create({ data: {
    name: 'Amina Aly', company: 'Individual',
    email: 'amina.aly@outlook.com', phone: '+258844009900',
  }});

  // Tags
  await prisma.clientTag.createMany({ data: [
    { clientId: cSparktech.id, tagId: tCorporate.id },
    { clientId: cSparktech.id, tagId: tPremium.id },
    { clientId: cGreenbush.id, tagId: tBranding.id },
    { clientId: cFIMOZA.id,    tagId: tPublic.id  },
    { clientId: cBACI.id,      tagId: tCorporate.id },
    { clientId: cBACI.id,      tagId: tPremium.id },
    { clientId: cMinEd.id,     tagId: tGoverno.id },
  ]});

  // FutureBriefings CRM
  await prisma.futureBriefing.createMany({ data: [
    { clientId: cSparktech.id, description: 'Lançamento de nova App Mobile Q4 2026', estimatedBudgetMzn: 1_500_000, temperature: 'HOT' },
    { clientId: cGreenbush.id, description: 'Rebranding corporativo completo 2027',  estimatedBudgetMzn:   500_000, temperature: 'WARM' },
    { clientId: cMCel.id,      description: 'Activação de produto no Mall Maputo',    estimatedBudgetMzn:   350_000, temperature: 'WARM' },
    { clientId: cFIMOZA.id,    description: 'Edição 2027 do festival — já contactaram', estimatedBudgetMzn: 2_000_000, temperature: 'HOT' },
  ]});

  // Comunicações CRM
  await prisma.communicationLog.createMany({ data: [
    { clientId: cSparktech.id, channel: 'MEETING', summary: 'Reunião de alinhamento sobre evento anual.', occurredAt: daysAgo(-90), recordedById: U['sales@gb.co.mz'].id },
    { clientId: cGreenbush.id, channel: 'EMAIL',   summary: 'Envio de portfólio de eventos corporativos.', occurredAt: daysAgo(-30), recordedById: U['sales@gb.co.mz'].id },
    { clientId: cBACI.id,      channel: 'PHONE',   summary: 'Contacto telefónico sobre disponibilidade.', occurredAt: daysAgo(-14), recordedById: U['sales@gb.co.mz'].id },
    { clientId: cMCel.id,      channel: 'WHATSAPP',summary: 'Partilha de proposta de activação.',          occurredAt: daysAgo(-7),  recordedById: U['sales@gb.co.mz'].id },
  ]});

  // ── 5. Fornecedores ────────────────────────────────────────────────────────

  console.info('   -> Fornecedores...');
  const sAV = await prisma.supplier.create({ data: {
    name: 'Som & Luz Moçambique Lda', contactName: 'Carlos Silva',
    email: 'carlos@somluz.co.mz', phone: '+258843332211',
    subcategories: ['AV','LOGISTICS'],
  }});
  const sCat = await prisma.supplier.create({ data: {
    name: 'Sabores do Índico Catering', contactName: 'Maria Antónia',
    email: 'maria@saboresindico.co.mz', phone: '+258825556677',
    subcategories: ['CATERING'],
  }});
  const sDec = await prisma.supplier.create({ data: {
    name: 'Décor Events Moçambique', contactName: 'Rui Machava',
    email: 'rui@decorevents.co.mz', phone: '+258841998877',
    subcategories: ['DECORATION'],
  }});

  // ── 6. Catálogo ───────────────────────────────────────────────────────────

  console.info('   -> Catálogo...');
  const iMovingHead = await prisma.catalogItem.create({ data: {
    code: 'INT-AV-001', name: 'Moving Head Beam 230W', ownership: 'INTERNAL', itemType: 'SIMPLE',
    baseCostMzn: 500, basePriceMzn: 1500, unit: 'un', totalQuantity: 12, active: true,
  }});
  const iLineArray = await prisma.catalogItem.create({ data: {
    code: 'INT-AV-002', name: 'Sistema Line Array Completo', ownership: 'INTERNAL', itemType: 'SIMPLE',
    baseCostMzn: 5000, basePriceMzn: 15000, unit: 'dia', totalQuantity: 2, active: true,
  }});
  const iMic = await prisma.catalogItem.create({ data: {
    code: 'INT-AV-003', name: 'Microfone Sem Fios Shure SM58', ownership: 'INTERNAL', itemType: 'SIMPLE',
    baseCostMzn: 100, basePriceMzn: 400, unit: 'un', totalQuantity: 8, active: true,
  }});
  const iPainel = await prisma.catalogItem.create({ data: {
    code: 'INT-AV-004', name: 'Painel LED P3 (módulo 0.5m²)', ownership: 'INTERNAL', itemType: 'SIMPLE',
    baseCostMzn: 1200, basePriceMzn: 4000, unit: 'm²', totalQuantity: 20, active: true,
  }});
  const iTenda = await prisma.catalogItem.create({ data: {
    code: 'EXT-LOG-001', name: 'Tenda Climatizada 20×10m', ownership: 'EXTERNAL', itemType: 'SIMPLE',
    externalSubcategory: 'LOGISTICS', supplierId: sAV.id,
    baseCostMzn: 25000, basePriceMzn: 35000, unit: 'dia', active: true,
  }});
  const iBuffet = await prisma.catalogItem.create({ data: {
    code: 'EXT-CAT-001', name: 'Buffet Premium (por pessoa)', ownership: 'EXTERNAL', itemType: 'SIMPLE',
    externalSubcategory: 'CATERING', supplierId: sCat.id,
    baseCostMzn: 1200, basePriceMzn: 1800, unit: 'pax', active: true,
  }});
  const iFlores = await prisma.catalogItem.create({ data: {
    code: 'EXT-DEC-001', name: 'Decoração Floral (arranjo de mesa)', ownership: 'EXTERNAL', itemType: 'SIMPLE',
    externalSubcategory: 'DECORATION', supplierId: sDec.id,
    baseCostMzn: 800, basePriceMzn: 1500, unit: 'un', active: true,
  }});
  const iLona = await prisma.catalogItem.create({ data: {
    code: 'INT-GFX-001', name: 'Impressão Lona (m²)', ownership: 'INTERNAL', itemType: 'SIMPLE',
    baseCostMzn: 150, basePriceMzn: 450, unit: 'm²', active: true,
  }});
  // Bundle
  const iKitBasico = await prisma.catalogItem.create({ data: {
    code: 'INT-BUN-001', name: 'Kit Som & Luz Básico', ownership: 'INTERNAL', itemType: 'BUNDLE',
    baseCostMzn: 2000, basePriceMzn: 5000, unit: 'dia', active: true,
    description: '2 Moving Heads, 1 Line Array, 2 Microfones',
  }});
  await prisma.bundleItem.createMany({ data: [
    { bundleId: iKitBasico.id, itemId: iMovingHead.id, quantity: 2 },
    { bundleId: iKitBasico.id, itemId: iLineArray.id,  quantity: 0.5 },
    { bundleId: iKitBasico.id, itemId: iMic.id,        quantity: 2 },
  ]});

  // ── 7. Staff operacional ──────────────────────────────────────────────────

  console.info('   -> Staff...');
  const [sAntonio, sJulio, sCarlos, sAna, sRui, sLucia, sFernando, sMaria] = await Promise.all([
    prisma.staff.create({ data: { fullName: 'António Mondlane', role: 'Técnico de Som Sénior', employmentType: 'EMPLOYEE',   dailyCostMzn: 3500, active: true } }),
    prisma.staff.create({ data: { fullName: 'Júlio Macuácua',   role: 'Operador de Luzes',      employmentType: 'FREELANCER', dailyCostMzn: 2500, active: true } }),
    prisma.staff.create({ data: { fullName: 'Carlos Tembe',     role: 'Auxiliar de Montagem',   employmentType: 'FREELANCER', dailyCostMzn: 1200, active: true } }),
    prisma.staff.create({ data: { fullName: 'Ana Cossa',        role: 'Técnica de Gráficos',    employmentType: 'EMPLOYEE',   dailyCostMzn: 2800, active: true } }),
    prisma.staff.create({ data: { fullName: 'Rui Chibante',     role: 'Director de Arte',       employmentType: 'EMPLOYEE',   dailyCostMzn: 4000, active: true } }),
    prisma.staff.create({ data: { fullName: 'Lúcia Mabunda',    role: 'Coordenadora de Eventos',employmentType: 'EMPLOYEE',   dailyCostMzn: 3200, active: true } }),
    prisma.staff.create({ data: { fullName: 'Fernando Chissano',role: 'Assistente Técnico',     employmentType: 'FREELANCER', dailyCostMzn: 1500, active: true } }),
    prisma.staff.create({ data: { fullName: 'Maria das Dores',  role: 'Logística e Armazém',    employmentType: 'EMPLOYEE',   dailyCostMzn: 2200, active: false } }),
  ]);

  // Equipas
  const teamAV = await prisma.team.create({ data: { name: 'Equipa Técnica AV' } });
  await prisma.teamMember.createMany({ data: [
    { teamId: teamAV.id, staffId: sAntonio.id },
    { teamId: teamAV.id, staffId: sJulio.id   },
  ]});
  const teamBranding = await prisma.team.create({ data: { name: 'Equipa de Branding & Gráficos' } });
  await prisma.teamMember.createMany({ data: [
    { teamId: teamBranding.id, staffId: sAna.id  },
    { teamId: teamBranding.id, staffId: sRui.id  },
  ]});

  // Presenças
  const staffIds = [sAntonio.id, sJulio.id, sCarlos.id, sAna.id, sRui.id, sLucia.id];
  for (let d = 5; d >= 1; d--) {
    for (const sid of staffIds) {
      await prisma.attendance.create({ data: {
        staffId: sid, date: daysAgo(-d), isWeekend: false,
        status: Math.random() > 0.15 ? 'PRESENT' : 'ABSENT_JUSTIFIED',
        recordedById: U['hr@gb.co.mz'].id,
      }});
    }
  }

  // ── 8. Checklist templates ─────────────────────────────────────────────────

  const tplEvento = await prisma.checklistTemplate.create({ data: { category: 'EVENTO', name: 'Checklist Padrão Eventos' } });
  await prisma.checklistTemplateItem.createMany({ data: [
    { templateId: tplEvento.id, title: 'Confirmar alimentação eléctrica com o local', requiresPhotoProof: false, sortOrder: 1 },
    { templateId: tplEvento.id, title: 'Montar estrutura e tirar foto-prova',         requiresPhotoProof: true,  sortOrder: 2 },
    { templateId: tplEvento.id, title: 'Soundcheck com todos os microfones',          requiresPhotoProof: false, sortOrder: 3 },
    { templateId: tplEvento.id, title: 'Limpeza de palco após montagem',              requiresPhotoProof: false, sortOrder: 4 },
  ]});
  const tplBranding = await prisma.checklistTemplate.create({ data: { category: 'BRANDING', name: 'Checklist Branding & Stands' } });
  await prisma.checklistTemplateItem.createMany({ data: [
    { templateId: tplBranding.id, title: 'Validar cores e ficheiros com o cliente',  requiresPhotoProof: false, sortOrder: 1 },
    { templateId: tplBranding.id, title: 'Enviar para impressão',                    requiresPhotoProof: false, sortOrder: 2 },
    { templateId: tplBranding.id, title: 'Montar stand e registar em foto',          requiresPhotoProof: true,  sortOrder: 3 },
  ]});

  // ── 9. Pipeline: Pedidos + Propostas + Projectos ──────────────────────────
  //
  // Distribuídos pelos últimos 12 meses para alimentar os gráficos de tendência.
  // ─────────────────────────────────────────────────────────────────────────────

  console.info('   -> Leads, Propostas, Projectos...');

  // ── HELPER para criar um projecto completo ────────────────────────────────

  async function mkProject(args: {
    code: string; name: string; clientId: string; category: 'EVENTO' | 'BRANDING';
    lifecycle: 'PLANNED' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
    supervisorId: string; location: string;
    eventStart: Date; eventEnd: Date; setupStart: Date; setupEnd: Date; teardownStart: Date; teardownEnd: Date;
    totalMzn: number; paidPct: number; estCostMzn: number; progressPct: number;
    pmTeam: string[]; description?: string;
  }) {
    const paidMzn  = Math.round(args.totalMzn * args.paidPct);
    const recvMzn  = args.totalMzn - paidMzn;
    return prisma.project.create({ data: {
      code: args.code, name: args.name, clientId: args.clientId, category: args.category,
      lifecycleStatus: args.lifecycle,
      supervisorId: args.supervisorId, location: args.location,
      setupStartDate: args.setupStart, setupEndDate: args.setupEnd,
      eventStartDate: args.eventStart, eventEndDate: args.eventEnd,
      teardownStartDate: args.teardownStart, teardownEndDate: args.teardownEnd,
      description: args.description,
      totalValueMzn: args.totalMzn, paidAmountMzn: paidMzn, receivableMzn: recvMzn,
      estimatedCostMzn: args.estCostMzn, progressPct: args.progressPct,
    }});
  }

  // ── PROJECTO 1: Concluído — há 11 meses ──────────────────────────────────

  const ev1Start = startOfMonth(-11);
  const pj1 = await mkProject({
    code: 'PRJ-2025-0001', name: 'Gala de Fim de Ano Sparktech 2025', clientId: cSparktech.id,
    category: 'EVENTO', lifecycle: 'COMPLETED', supervisorId: U['pm1@gb.co.mz'].id,
    location: 'Hotel Polana, Maputo', description: 'Gala anual da Sparktech.',
    eventStart: ev1Start, eventEnd: new Date(ev1Start.getTime() + 8*3600_000),
    setupStart: new Date(ev1Start.getTime() - 12*3600_000), setupEnd: ev1Start,
    teardownStart: new Date(ev1Start.getTime() + 8*3600_000), teardownEnd: new Date(ev1Start.getTime() + 12*3600_000),
    totalMzn: 750_000, paidPct: 1, estCostMzn: 320_000, progressPct: 100,
    pmTeam: [U['pm1@gb.co.mz'].id, U['ops@gb.co.mz'].id],
  });
  await prisma.projectStatusHistory.create({ data: { projectId: pj1.id, fieldChanged: 'lifecycleStatus', oldValue: 'IN_PROGRESS', newValue: 'COMPLETED', changedById: U['director@gb.co.mz'].id } });
  await prisma.projectTeam.createMany({ data: [{ projectId: pj1.id, userId: U['pm1@gb.co.mz'].id }, { projectId: pj1.id, userId: U['ops@gb.co.mz'].id }] });
  await prisma.projectTag.createMany({ data: [{ projectId: pj1.id, tagId: tPremium.id }, { projectId: pj1.id, tagId: tCorporate.id }] });

  // ── PROJECTO 2: Concluído — há 9 meses ────────────────────────────────────

  const ev2Start = startOfMonth(-9);
  const pj2 = await mkProject({
    code: 'PRJ-2025-0002', name: 'Lançamento de Produto MCel Q3 2025', clientId: cMCel.id,
    category: 'EVENTO', lifecycle: 'COMPLETED', supervisorId: U['pm2@gb.co.mz'].id,
    location: 'Mall Maputo', description: 'Activação e lançamento de novo plano pré-pago.',
    eventStart: ev2Start, eventEnd: new Date(ev2Start.getTime() + 6*3600_000),
    setupStart: new Date(ev2Start.getTime() - 8*3600_000), setupEnd: ev2Start,
    teardownStart: new Date(ev2Start.getTime() + 6*3600_000), teardownEnd: new Date(ev2Start.getTime() + 10*3600_000),
    totalMzn: 420_000, paidPct: 1, estCostMzn: 170_000, progressPct: 100,
    pmTeam: [U['pm2@gb.co.mz'].id],
  });
  await prisma.projectTeam.create({ data: { projectId: pj2.id, userId: U['pm2@gb.co.mz'].id } });

  // ── PROJECTO 3: Concluído — há 7 meses ────────────────────────────────────

  const ev3Start = startOfMonth(-7);
  const pj3 = await mkProject({
    code: 'PRJ-2025-0003', name: 'Rebranding Stand BACI Expo 2025', clientId: cBACI.id,
    category: 'BRANDING', lifecycle: 'COMPLETED', supervisorId: U['pm1@gb.co.mz'].id,
    location: 'Centro de Conferências Joaquim Chissano', description: 'Stand premium para a Expo Financeira.',
    eventStart: ev3Start, eventEnd: new Date(ev3Start.getTime() + 3*24*3600_000),
    setupStart: new Date(ev3Start.getTime() - 24*3600_000), setupEnd: ev3Start,
    teardownStart: new Date(ev3Start.getTime() + 3*24*3600_000), teardownEnd: new Date(ev3Start.getTime() + 3.5*24*3600_000),
    totalMzn: 580_000, paidPct: 1, estCostMzn: 230_000, progressPct: 100,
    pmTeam: [U['pm1@gb.co.mz'].id],
  });
  await prisma.projectTeam.create({ data: { projectId: pj3.id, userId: U['pm1@gb.co.mz'].id } });
  await prisma.projectTag.createMany({ data: [{ projectId: pj3.id, tagId: tBranding.id }, { projectId: pj3.id, tagId: tCorporate.id }] });

  // ── PROJECTO 4: Concluído — há 5 meses ────────────────────────────────────

  const ev4Start = startOfMonth(-5);
  const pj4 = await mkProject({
    code: 'PRJ-2025-0004', name: 'FIMoZA — Festival Internacional de Maputo 2025', clientId: cFIMOZA.id,
    category: 'EVENTO', lifecycle: 'COMPLETED', supervisorId: U['pm2@gb.co.mz'].id,
    location: 'Praça da Independência, Maputo', description: 'Produção completa do festival de artes.',
    eventStart: ev4Start, eventEnd: new Date(ev4Start.getTime() + 3*24*3600_000),
    setupStart: new Date(ev4Start.getTime() - 2*24*3600_000), setupEnd: ev4Start,
    teardownStart: new Date(ev4Start.getTime() + 3*24*3600_000), teardownEnd: new Date(ev4Start.getTime() + 4*24*3600_000),
    totalMzn: 1_800_000, paidPct: 1, estCostMzn: 850_000, progressPct: 100,
    pmTeam: [U['pm2@gb.co.mz'].id, U['ops@gb.co.mz'].id],
  });
  await prisma.projectTeam.createMany({ data: [{ projectId: pj4.id, userId: U['pm2@gb.co.mz'].id }, { projectId: pj4.id, userId: U['ops@gb.co.mz'].id }] });
  await prisma.projectTag.createMany({ data: [{ projectId: pj4.id, tagId: tPublic.id }] });

  // ── PROJECTO 5: Concluído — há 3 meses ────────────────────────────────────

  const ev5Start = startOfMonth(-3);
  const pj5 = await mkProject({
    code: 'PRJ-2026-0001', name: 'Conferência MINED — Educação para o Futuro', clientId: cMinEd.id,
    category: 'EVENTO', lifecycle: 'COMPLETED', supervisorId: U['pm1@gb.co.mz'].id,
    location: 'Hotel Radisson Blu, Maputo', description: 'Conferência nacional com 500 participantes.',
    eventStart: ev5Start, eventEnd: new Date(ev5Start.getTime() + 2*24*3600_000),
    setupStart: new Date(ev5Start.getTime() - 24*3600_000), setupEnd: ev5Start,
    teardownStart: new Date(ev5Start.getTime() + 2*24*3600_000), teardownEnd: new Date(ev5Start.getTime() + 2.5*24*3600_000),
    totalMzn: 950_000, paidPct: 1, estCostMzn: 400_000, progressPct: 100,
    pmTeam: [U['pm1@gb.co.mz'].id],
  });
  await prisma.projectTeam.create({ data: { projectId: pj5.id, userId: U['pm1@gb.co.mz'].id } });
  await prisma.projectTag.createMany({ data: [{ projectId: pj5.id, tagId: tGoverno.id }] });

  // ── PROJECTO 6: Concluído — há 1 mês ─────────────────────────────────────

  const ev6Start = startOfMonth(-1);
  const pj6 = await mkProject({
    code: 'PRJ-2026-0002', name: 'Gala Corpo Diplomático Maputo 2026', clientId: cGreenbush.id,
    category: 'EVENTO', lifecycle: 'COMPLETED', supervisorId: U['pm2@gb.co.mz'].id,
    location: 'Palácio das Conferências, Maputo', description: 'Evento de gala para o corpo diplomático.',
    eventStart: ev6Start, eventEnd: new Date(ev6Start.getTime() + 6*3600_000),
    setupStart: new Date(ev6Start.getTime() - 10*3600_000), setupEnd: ev6Start,
    teardownStart: new Date(ev6Start.getTime() + 6*3600_000), teardownEnd: new Date(ev6Start.getTime() + 10*3600_000),
    totalMzn: 680_000, paidPct: 0.5, estCostMzn: 290_000, progressPct: 100,
    pmTeam: [U['pm2@gb.co.mz'].id],
  });
  await prisma.projectTeam.create({ data: { projectId: pj6.id, userId: U['pm2@gb.co.mz'].id } });
  await prisma.projectTag.createMany({ data: [{ projectId: pj6.id, tagId: tPremium.id }] });

  // ── PROJECTO 7: ACTIVO (este mês) — a principal proposta convertida ────────

  const ev7Start = daysAgo(32); // evento daqui a 32 dias
  const pj7 = await mkProject({
    code: 'PRJ-2026-0003', name: 'Gala Tecnológica Sparktech 2026', clientId: cSparktech.id,
    category: 'EVENTO', lifecycle: 'IN_PROGRESS', supervisorId: U['pm1@gb.co.mz'].id,
    location: 'Hotel Polana, Sala Moçambique', description: 'Evento anual de gala para investidores e parceiros.',
    eventStart: ev7Start, eventEnd: new Date(ev7Start.getTime() + 6*3600_000),
    setupStart: new Date(ev7Start.getTime() - 10*3600_000), setupEnd: ev7Start,
    teardownStart: new Date(ev7Start.getTime() + 6*3600_000), teardownEnd: new Date(ev7Start.getTime() + 10*3600_000),
    totalMzn: 611_325, paidPct: 0.5, estCostMzn: 250_000, progressPct: 35,
    pmTeam: [U['pm1@gb.co.mz'].id, U['ops@gb.co.mz'].id],
  });
  await prisma.projectTeam.createMany({ data: [{ projectId: pj7.id, userId: U['pm1@gb.co.mz'].id }, { projectId: pj7.id, userId: U['ops@gb.co.mz'].id }] });
  await prisma.projectTag.createMany({ data: [{ projectId: pj7.id, tagId: tPremium.id }, { projectId: pj7.id, tagId: tCorporate.id }] });
  await prisma.projectStatusHistory.create({ data: { projectId: pj7.id, fieldChanged: 'lifecycleStatus', oldValue: 'PLANNED', newValue: 'IN_PROGRESS', changedById: U['director@gb.co.mz'].id } });

  // ── PROJECTO 8: ACTIVO — activação MCel ────────────────────────────────────

  const ev8Start = daysAgo(21);
  const pj8 = await mkProject({
    code: 'PRJ-2026-0004', name: 'Activação MCel — Lançamento 5G Moçambique', clientId: cMCel.id,
    category: 'EVENTO', lifecycle: 'IN_PROGRESS', supervisorId: U['pm2@gb.co.mz'].id,
    location: 'Mall Maputo', description: 'Activação e roadshow de lançamento da rede 5G.',
    eventStart: ev8Start, eventEnd: new Date(ev8Start.getTime() + 3*24*3600_000),
    setupStart: new Date(ev8Start.getTime() - 24*3600_000), setupEnd: ev8Start,
    teardownStart: new Date(ev8Start.getTime() + 3*24*3600_000), teardownEnd: new Date(ev8Start.getTime() + 3.5*24*3600_000),
    totalMzn: 490_000, paidPct: 0.5, estCostMzn: 200_000, progressPct: 60,
    pmTeam: [U['pm2@gb.co.mz'].id],
  });
  await prisma.projectTeam.create({ data: { projectId: pj8.id, userId: U['pm2@gb.co.mz'].id } });

  // ── PROJECTO 9: PLANEADO — FIMoZA 2026 ────────────────────────────────────

  const ev9Start = daysAgo(-90);
  const pj9 = await mkProject({
    code: 'PRJ-2026-0005', name: 'FIMoZA 2026 — Produção Técnica', clientId: cFIMOZA.id,
    category: 'EVENTO', lifecycle: 'PLANNED', supervisorId: U['pm2@gb.co.mz'].id,
    location: 'Praça da Independência, Maputo', description: 'Produção técnica completa do FIMoZA edição 2026.',
    eventStart: ev9Start, eventEnd: new Date(ev9Start.getTime() + 4*24*3600_000),
    setupStart: new Date(ev9Start.getTime() - 3*24*3600_000), setupEnd: ev9Start,
    teardownStart: new Date(ev9Start.getTime() + 4*24*3600_000), teardownEnd: new Date(ev9Start.getTime() + 5*24*3600_000),
    totalMzn: 2_100_000, paidPct: 0.3, estCostMzn: 900_000, progressPct: 10,
    pmTeam: [U['pm2@gb.co.mz'].id, U['ops@gb.co.mz'].id],
  });
  await prisma.projectTeam.createMany({ data: [{ projectId: pj9.id, userId: U['pm2@gb.co.mz'].id }, { projectId: pj9.id, userId: U['ops@gb.co.mz'].id }] });

  // ── PROJECTO 10: CANCELADO ─────────────────────────────────────────────────

  const ev10Start = startOfMonth(-2);
  const pj10 = await mkProject({
    code: 'PRJ-2026-0006', name: 'Casamento Privado — Amina Aly', clientId: cAmina.id,
    category: 'EVENTO', lifecycle: 'CANCELLED', supervisorId: U['pm1@gb.co.mz'].id,
    location: 'Quinta da Bela Vista, Matola', description: 'Projecto cancelado a pedido do cliente.',
    eventStart: ev10Start, eventEnd: new Date(ev10Start.getTime() + 8*3600_000),
    setupStart: new Date(ev10Start.getTime() - 12*3600_000), setupEnd: ev10Start,
    teardownStart: new Date(ev10Start.getTime() + 8*3600_000), teardownEnd: new Date(ev10Start.getTime() + 12*3600_000),
    totalMzn: 220_000, paidPct: 0, estCostMzn: 100_000, progressPct: 0,
    pmTeam: [],
  });
  await prisma.projectStatusHistory.create({ data: { projectId: pj10.id, fieldChanged: 'lifecycleStatus', oldValue: 'PLANNED', newValue: 'CANCELLED', changedById: U['director@gb.co.mz'].id, note: 'Cancelado a pedido do cliente por razões pessoais.' } });

  // ── 10. Alocações de equipamento ──────────────────────────────────────────

  await prisma.equipmentAllocation.createMany({ data: [
    { catalogItemId: iLineArray.id,  projectId: pj7.id, quantity: 1, startDate: new Date(ev7Start.getTime() - 10*3600_000), endDate: new Date(ev7Start.getTime() + 10*3600_000) },
    { catalogItemId: iMovingHead.id, projectId: pj7.id, quantity: 8, startDate: new Date(ev7Start.getTime() - 10*3600_000), endDate: new Date(ev7Start.getTime() + 10*3600_000) },
    { catalogItemId: iPainel.id,     projectId: pj7.id, quantity: 10, startDate: new Date(ev7Start.getTime() - 10*3600_000), endDate: new Date(ev7Start.getTime() + 10*3600_000) },
    { catalogItemId: iLineArray.id,  projectId: pj8.id, quantity: 2, startDate: new Date(ev8Start.getTime() - 24*3600_000), endDate: new Date(ev8Start.getTime() + 4*24*3600_000) },
    { catalogItemId: iPainel.id,     projectId: pj8.id, quantity: 6, startDate: new Date(ev8Start.getTime() - 24*3600_000), endDate: new Date(ev8Start.getTime() + 4*24*3600_000) },
  ]});

  // ── 11. Alocações de staff ─────────────────────────────────────────────────

  await prisma.staffAllocation.createMany({ data: [
    { staffId: sAntonio.id, projectId: pj7.id, allocatedDays: 2, costMzn: 7000, roleOnProject: 'Direcção de Som FOH' },
    { staffId: sJulio.id,   projectId: pj7.id, allocatedDays: 2, costMzn: 5000, roleOnProject: 'Controlo de Luzes' },
    { staffId: sCarlos.id,  projectId: pj7.id, allocatedDays: 1, costMzn: 1200, roleOnProject: 'Montagem' },
    { staffId: sAntonio.id, projectId: pj8.id, allocatedDays: 4, costMzn: 14000, roleOnProject: 'Técnico de Som' },
    { staffId: sLucia.id,   projectId: pj8.id, allocatedDays: 4, costMzn: 12800, roleOnProject: 'Coordenação de Evento' },
  ]});

  // ── 12. Pagamentos a fornecedores ─────────────────────────────────────────

  await prisma.supplierPayment.createMany({ data: [
    { supplierId: sCat.id, projectId: pj7.id, amountMzn: 180000, status: 'CONFIRMED', notes: 'Buffet para 150 convidados' },
    { supplierId: sAV.id,  projectId: pj8.id, amountMzn: 80000,  status: 'REQUESTED', notes: 'Aluguer de tendas roadshow' },
    { supplierId: sDec.id, projectId: pj7.id, amountMzn: 45000,  status: 'CONFIRMED', notes: 'Decoração floral salão' },
  ]});

  // ── 13. Leads (Pedidos) ────────────────────────────────────────────────────

  console.info('   -> Leads...');

  const [ld1, ld2, ld3, ld4, ld5, ld6, ld7, ld8, ld9, ld10] = await Promise.all([
    // Convertido — ligado ao projecto 7
    prisma.lead.create({ data: {
      code: 'LD-2026-0001', clientId: cSparktech.id, category: 'EVENTO',
      eventName: 'Gala Tecnológica Sparktech 2026', eventType: 'CORPORATE',
      briefing: 'Evento anual de gala para investidores e parceiros.',
      requirements: 'Palco, painel LED, som de alta fidelidade e iluminação.', expectedGuests: 150,
      venueName: 'Hotel Polana, Sala Moçambique', estimatedBudgetMzn: 800_000,
      priority: 'HIGH', source: 'REFERRAL', status: 'CONVERTED',
      ownerId: U['sales@gb.co.mz'].id, convertedAt: daysAgo(-60),
      eventDate: ev7Start, companyPlannedDate: daysAgo(-75),
    }}),
    // Em negociação
    prisma.lead.create({ data: {
      code: 'LD-2026-0002', clientId: cGreenbush.id, category: 'BRANDING',
      eventName: 'Rebranding Stand Comercial Greenbush', eventType: 'OUTRO',
      briefing: 'Novos painéis e materiais gráficos para stands de feiras.',
      estimatedBudgetMzn: 300_000, priority: 'MEDIUM', source: 'EMAIL',
      status: 'NEGOTIATION', ownerId: U['sales@gb.co.mz'].id, companyPlannedDate: daysAgo(10),
    }}),
    // Perdido
    prisma.lead.create({ data: {
      code: 'LD-2026-0003', clientId: cManuel.id, category: 'EVENTO',
      eventName: 'Festa de Aniversário Privada', eventType: 'PRIVADO',
      briefing: 'Festa privada com DJ e Buffet.', estimatedBudgetMzn: 80_000,
      status: 'LOST', lostReason: 'Orçamento insuficiente para as especificações.', source: 'PHONE',
      ownerId: U['sales@gb.co.mz'].id, companyPlannedDate: daysAgo(-120),
    }}),
    // Novo
    prisma.lead.create({ data: {
      code: 'LD-2026-0004', clientId: cBACI.id, category: 'EVENTO',
      eventName: 'Assembleia Geral de Accionistas BACI 2026', eventType: 'CORPORATE',
      briefing: 'Assembleia formal com transmissão ao vivo para 300 accionistas.',
      estimatedBudgetMzn: 650_000, priority: 'HIGH', source: 'REFERRAL',
      status: 'NEW', ownerId: U['sales@gb.co.mz'].id, companyPlannedDate: daysAgo(14),
    }}),
    // Qualificação
    prisma.lead.create({ data: {
      code: 'LD-2026-0005', clientId: cMCel.id, category: 'EVENTO',
      eventName: 'Roadshow MCel — Cidades do Interior', eventType: 'CORPORATE',
      briefing: 'Activação itinerante por 5 cidades moçambicanas.',
      estimatedBudgetMzn: 1_200_000, priority: 'URGENT', source: 'SOCIAL',
      status: 'QUALIFYING', ownerId: U['sales@gb.co.mz'].id, companyPlannedDate: daysAgo(7),
    }}),
    // Convertido — ligado ao projecto 8
    prisma.lead.create({ data: {
      code: 'LD-2026-0006', clientId: cMCel.id, category: 'EVENTO',
      eventName: 'Activação MCel — Lançamento 5G Moçambique', eventType: 'CORPORATE',
      briefing: 'Activação no Mall Maputo para lançamento da rede 5G.',
      estimatedBudgetMzn: 500_000, priority: 'HIGH', source: 'EMAIL',
      status: 'CONVERTED', ownerId: U['sales@gb.co.mz'].id, convertedAt: daysAgo(-30),
      eventDate: ev8Start, companyPlannedDate: daysAgo(-45),
    }}),
    // Cancelado
    prisma.lead.create({ data: {
      code: 'LD-2026-0007', clientId: cAmina.id, category: 'EVENTO',
      eventName: 'Casamento Privado — Amina Aly', eventType: 'CASAMENTO',
      briefing: 'Casamento no jardim com buffet para 200 convidados.',
      estimatedBudgetMzn: 220_000, priority: 'MEDIUM', source: 'REFERRAL',
      status: 'CANCELLED', ownerId: U['sales@gb.co.mz'].id,
    }}),
    // Convertido — MINED
    prisma.lead.create({ data: {
      code: 'LD-2025-0001', clientId: cMinEd.id, category: 'EVENTO',
      eventName: 'Conferência MINED — Educação para o Futuro', eventType: 'CONFERENCIA',
      briefing: 'Conferência nacional com 500 participantes e transmissão online.',
      estimatedBudgetMzn: 1_000_000, priority: 'HIGH', source: 'EMAIL',
      status: 'CONVERTED', ownerId: U['sales@gb.co.mz'].id, convertedAt: startOfMonth(-4),
      eventDate: ev5Start, companyPlannedDate: startOfMonth(-5),
    }}),
    // Novo recente
    prisma.lead.create({ data: {
      code: 'LD-2026-0008', clientId: cFIMOZA.id, category: 'EVENTO',
      eventName: 'FIMoZA 2026 — Produção Técnica', eventType: 'CONCERTO',
      briefing: 'Produção técnica completa da edição 2026 do festival.',
      estimatedBudgetMzn: 2_500_000, priority: 'URGENT', source: 'REFERRAL',
      status: 'CONVERTED', ownerId: U['sales@gb.co.mz'].id, convertedAt: daysAgo(-45),
      eventDate: ev9Start, companyPlannedDate: daysAgo(-60),
    }}),
    // Qualificação — novo
    prisma.lead.create({ data: {
      code: 'LD-2026-0009', clientId: cBACI.id, category: 'BRANDING',
      eventName: 'Rebranding Visual BACI — Identidade Corporativa 2026', eventType: 'OUTRO',
      briefing: 'Renovação da identidade visual e materiais de comunicação.',
      estimatedBudgetMzn: 450_000, priority: 'MEDIUM', source: 'EMAIL',
      status: 'QUALIFYING', ownerId: U['sales@gb.co.mz'].id, companyPlannedDate: daysAgo(21),
    }}),
  ]);

  // Condicionantes
  await prisma.leadCondition.createMany({ data: [
    { leadId: ld1.id, description: 'Depósito de 50% para adjudicação.', resolved: true, resolvedAt: daysAgo(-60) },
    { leadId: ld1.id, description: 'Aprovação municipal do plano de segurança.', resolved: true, resolvedAt: daysAgo(-55) },
    { leadId: ld4.id, description: 'Carta de autorização da administração do BACI.', resolved: false },
    { leadId: ld5.id, description: 'Aprovação do conselho executivo da MCel.',        resolved: false },
  ]});

  // ── 14. Propostas ─────────────────────────────────────────────────────────

  console.info('   -> Propostas...');

  // Proposta 1: ACCEPTED — Sparktech Gala (ligada a pj7)
  const pr1 = await prisma.proposal.create({ data: {
    code: 'PROP-2026-0001', leadId: ld1.id, clientId: cSparktech.id, category: 'EVENTO',
    version: 1, title: 'Proposta Gala Tecnológica Sparktech 2026', status: 'APROVADA',
    validUntil: daysAgo(-30), eventDate: ev7Start, setupDate: new Date(ev7Start.getTime() - 10*3600_000),
    sentAt: daysAgo(-65), respondedAt: daysAgo(-60),
    preparedById: U['sales@gb.co.mz'].id, approvedById: U['director@gb.co.mz'].id,
    convertedProjectId: pj7.id,
  }});
  await prisma.proposalTechnical.create({ data: { proposalId: pr1.id, status: 'FINALIZED', scopeDescription: 'Palco modular, PA Line Array, iluminação cénica com 8 Moving Heads, painel LED 5m².' } });
  const pf1 = await prisma.proposalFinancial.create({ data: { proposalId: pr1.id, status: 'FINALIZED', subtotalMzn: 550_000, discountPct: 5, discountMzn: 27_500, taxPct: 17, totalMzn: 611_325, marginPct: 62, paymentTermType: 'SPLIT', depositPct: 50 } });
  await prisma.proposalLine.createMany({ data: [
    { financialId: pf1.id, catalogItemId: iLineArray.id,  description: 'Aluguer Line Array Completo', quantity: 1, unit: 'dia', unitCostMzn: 5000, unitPriceMzn: 150_000, lineTotalMzn: 150_000, sortOrder: 1 },
    { financialId: pf1.id, catalogItemId: iMovingHead.id, description: 'Moving Heads Beam 230W ×8',   quantity: 8, unit: 'un',  unitCostMzn:  500, unitPriceMzn:  15_000, lineTotalMzn: 120_000, sortOrder: 2 },
    { financialId: pf1.id, catalogItemId: iBuffet.id,     description: 'Buffet Premium 150 pax',      quantity: 150, unit: 'pax', unitCostMzn: 1200, unitPriceMzn: 1_800, lineTotalMzn: 270_000, sortOrder: 3 },
    { financialId: pf1.id, catalogItemId: iPainel.id,     description: 'Painel LED P3 10m²',          quantity: 10, unit: 'm²', unitCostMzn: 1200, unitPriceMzn: 4_000,  lineTotalMzn:  40_000, sortOrder: 4 },
  ]});

  // Proposta 2: ACCEPTED — MCel 5G (ligada a pj8)
  const pr2 = await prisma.proposal.create({ data: {
    code: 'PROP-2026-0002', leadId: ld6.id, clientId: cMCel.id, category: 'EVENTO',
    version: 1, title: 'Proposta Activação MCel 5G', status: 'APROVADA',
    validUntil: daysAgo(-10), eventDate: ev8Start,
    sentAt: daysAgo(-40), respondedAt: daysAgo(-35),
    preparedById: U['sales@gb.co.mz'].id, approvedById: U['director@gb.co.mz'].id,
    convertedProjectId: pj8.id,
  }});
  await prisma.proposalTechnical.create({ data: { proposalId: pr2.id, status: 'FINALIZED', scopeDescription: 'Stage de activação, dois Line Arrays, painel LED de fundo.' } });
  const pf2 = await prisma.proposalFinancial.create({ data: { proposalId: pr2.id, status: 'FINALIZED', subtotalMzn: 420_000, taxPct: 17, totalMzn: 491_400, marginPct: 58, paymentTermType: 'SPLIT', depositPct: 50 } });
  await prisma.proposalLine.createMany({ data: [
    { financialId: pf2.id, catalogItemId: iLineArray.id, description: 'Line Array Duplo (2 sistemas)', quantity: 2, unit: 'dia', unitCostMzn: 5000, unitPriceMzn: 120_000, lineTotalMzn: 240_000, sortOrder: 1 },
    { financialId: pf2.id, catalogItemId: iPainel.id,    description: 'Painel LED Fundo 6m²',           quantity: 6, unit: 'm²', unitCostMzn: 1200, unitPriceMzn: 30_000, lineTotalMzn: 180_000, sortOrder: 2 },
  ]});

  // Proposta 3: UNDER_NEGOTIATION — Greenbush Branding
  const pr3 = await prisma.proposal.create({ data: {
    code: 'PROP-2026-0003', leadId: ld2.id, clientId: cGreenbush.id, category: 'BRANDING',
    version: 1, title: 'Proposta Stand Comercial Greenbush 2026', status: 'EM_PREPARACAO',
    validUntil: daysAgo(30), preparedById: U['sales@gb.co.mz'].id,
  }});
  await prisma.proposalTechnical.create({ data: { proposalId: pr3.id, status: 'IN_PROGRESS', scopeDescription: 'Painéis publicitários em lona impressa, iluminação LED fixa.' } });
  await prisma.proposalFinancial.create({ data: { proposalId: pr3.id, status: 'DRAFT', subtotalMzn: 200_000, totalMzn: 234_000 } });

  // Proposta 4: SENT — BACI Assembleia
  const pr4 = await prisma.proposal.create({ data: {
    code: 'PROP-2026-0004', leadId: ld4.id, clientId: cBACI.id, category: 'EVENTO',
    version: 1, title: 'Proposta Assembleia Geral BACI 2026', status: 'ENVIADA',
    validUntil: daysAgo(21), sentAt: daysAgo(-3), preparedById: U['sales@gb.co.mz'].id,
  }});
  await prisma.proposalTechnical.create({ data: { proposalId: pr4.id, status: 'FINALIZED', scopeDescription: 'Sala de conferências com transmissão online, painel LED e tradução simultânea.' } });
  const pf4 = await prisma.proposalFinancial.create({ data: { proposalId: pr4.id, status: 'FINALIZED', subtotalMzn: 560_000, taxPct: 17, totalMzn: 655_200, marginPct: 55, paymentTermType: 'UPFRONT' } });
  await prisma.proposalLine.createMany({ data: [
    { financialId: pf4.id, catalogItemId: iLineArray.id,  description: 'Sistema de som para conferência', quantity: 1, unit: 'dia', unitCostMzn: 5000, unitPriceMzn: 80_000, lineTotalMzn: 80_000, sortOrder: 1 },
    { financialId: pf4.id, catalogItemId: iPainel.id,     description: 'Painel LED 8m²', quantity: 8, unit: 'm²', unitCostMzn: 1200, unitPriceMzn: 35_000, lineTotalMzn: 280_000, sortOrder: 2 },
    { financialId: pf4.id, catalogItemId: iBuffet.id,     description: 'Coffeebreak e almoço 300 pax', quantity: 300, unit: 'pax', unitCostMzn: 600, unitPriceMzn: 1_000, lineTotalMzn: 300_000, sortOrder: 3 },
  ]});

  // Proposta 5: DRAFT — MCel Roadshow
  const pr5 = await prisma.proposal.create({ data: {
    code: 'PROP-2026-0005', leadId: ld5.id, clientId: cMCel.id, category: 'EVENTO',
    version: 1, title: 'Proposta Roadshow MCel Interior', status: 'NAO_ENVIADA',
    preparedById: U['sales@gb.co.mz'].id,
  }});
  await prisma.proposalTechnical.create({ data: { proposalId: pr5.id, status: 'IN_PROGRESS', scopeDescription: 'Kit portátil para 5 cidades: Nampula, Beira, Tete, Quelimane, Pemba.' } });
  await prisma.proposalFinancial.create({ data: { proposalId: pr5.id, status: 'DRAFT', subtotalMzn: 1_050_000, totalMzn: 1_228_500 } });

  // Proposta 6: REJECTED — Festa Privada
  const pr6 = await prisma.proposal.create({ data: {
    code: 'PROP-2026-0006', leadId: ld3.id, clientId: cManuel.id, category: 'EVENTO',
    version: 1, title: 'Proposta Festa Aniversário Manuel Sousa', status: 'REVERTIDA',
    validUntil: daysAgo(-130), sentAt: daysAgo(-125), respondedAt: daysAgo(-118),
    rejectionReason: 'Cliente optou por um fornecedor mais barato.', preparedById: U['sales@gb.co.mz'].id,
  }});
  await prisma.proposalTechnical.create({ data: { proposalId: pr6.id, status: 'FINALIZED' } });
  await prisma.proposalFinancial.create({ data: { proposalId: pr6.id, status: 'FINALIZED', subtotalMzn: 75_000, totalMzn: 87_750 } });

  // Proposta 7: ACCEPTED — MINED (ligada a pj5)
  const pr7 = await prisma.proposal.create({ data: {
    code: 'PROP-2025-0007', leadId: ld8.id, clientId: cMinEd.id, category: 'EVENTO',
    version: 1, title: 'Proposta Conferência MINED 2025', status: 'APROVADA',
    validUntil: startOfMonth(-4), eventDate: ev5Start,
    sentAt: startOfMonth(-5), respondedAt: startOfMonth(-4),
    preparedById: U['sales@gb.co.mz'].id, approvedById: U['director@gb.co.mz'].id,
    convertedProjectId: pj5.id,
  }});
  await prisma.proposalTechnical.create({ data: { proposalId: pr7.id, status: 'FINALIZED', scopeDescription: 'Auditório com PA, painel LED, filmagem e transmissão ao vivo.' } });
  await prisma.proposalFinancial.create({ data: { proposalId: pr7.id, status: 'FINALIZED', subtotalMzn: 820_000, taxPct: 17, totalMzn: 959_400, marginPct: 58, paymentTermType: 'UPFRONT' } });

  // Proposta 8: ACCEPTED — FIMoZA (ligada a pj9)
  const pr8 = await prisma.proposal.create({ data: {
    code: 'PROP-2026-0008', leadId: ld9.id, clientId: cFIMOZA.id, category: 'EVENTO',
    version: 1, title: 'Proposta FIMoZA 2026 — Produção Técnica', status: 'APROVADA',
    validUntil: daysAgo(60), eventDate: ev9Start,
    sentAt: daysAgo(-50), respondedAt: daysAgo(-45),
    preparedById: U['sales@gb.co.mz'].id, approvedById: U['director@gb.co.mz'].id,
    convertedProjectId: pj9.id,
  }});
  await prisma.proposalTechnical.create({ data: { proposalId: pr8.id, status: 'FINALIZED', scopeDescription: 'Palco principal 15×12m, PA Line Array triple stack, iluminação festival, gerador.' } });
  const pf8 = await prisma.proposalFinancial.create({ data: { proposalId: pr8.id, status: 'FINALIZED', subtotalMzn: 1_800_000, taxPct: 17, totalMzn: 2_106_000, marginPct: 52, paymentTermType: 'SPLIT', depositPct: 30 } });
  await prisma.proposalLine.createMany({ data: [
    { financialId: pf8.id, catalogItemId: iLineArray.id,  description: 'PA Line Array Triple Stack', quantity: 3, unit: 'dia', unitCostMzn: 5000, unitPriceMzn: 200_000, lineTotalMzn: 600_000, sortOrder: 1 },
    { financialId: pf8.id, catalogItemId: iMovingHead.id, description: 'Moving Heads Festival ×24', quantity: 24, unit: 'un', unitCostMzn: 500, unitPriceMzn: 12_000, lineTotalMzn: 288_000, sortOrder: 2 },
    { financialId: pf8.id, catalogItemId: iTenda.id,      description: 'Tendas de Backstage', quantity: 4, unit: 'dia', unitCostMzn: 25000, unitPriceMzn: 50_000, lineTotalMzn: 200_000, sortOrder: 3 },
    { financialId: pf8.id, catalogItemId: iBuffet.id,     description: 'Catering Staff & Artistas', quantity: 80, unit: 'pax', unitCostMzn: 1200, unitPriceMzn: 2_000, lineTotalMzn: 160_000, sortOrder: 4 },
  ]});

  // ── 15. Tarefas ───────────────────────────────────────────────────────────

  console.info('   -> Tarefas...');

  // Projecto 7 — Sparktech Gala
  const t1 = await prisma.task.create({ data: {
    title: 'Montagem de Iluminação e Estrutura de Palco', contextType: 'PROJECT', contextId: pj7.id,
    assigneeId: U['pm1@gb.co.mz'].id, dueDate: new Date(ev7Start.getTime() - 8*3600_000),
    priority: 'HIGH', status: 'TODO', requiresPhotoProof: true,
    description: 'Montagem dos 8 Moving Heads e cablagem DMX. Foto obrigatória após conclusão.',
  }});
  await prisma.task.create({ data: {
    title: 'Passagem de Som — Soundcheck Completo', contextType: 'PROJECT', contextId: pj7.id,
    assigneeId: U['pm1@gb.co.mz'].id, dueDate: new Date(ev7Start.getTime() - 3*3600_000),
    priority: 'HIGH', status: 'TODO', requiresPhotoProof: false,
    description: 'Soundcheck com todos os microfones. Calibrar PA para a sala.',
  }});
  await prisma.task.create({ data: {
    title: 'Confirmação de Alimentação Eléctrica com Hotel', contextType: 'PROJECT', contextId: pj7.id,
    assigneeId: U['ops@gb.co.mz'].id, dueDate: daysAgo(7),
    priority: 'MEDIUM', status: 'IN_PROGRESS', requiresPhotoProof: false,
  }});
  await prisma.task.create({ data: {
    title: 'Coordenação de Logística de Catering com Fornecedor', contextType: 'PROJECT', contextId: pj7.id,
    assigneeId: U['ops@gb.co.mz'].id, dueDate: daysAgo(14),
    priority: 'MEDIUM', status: 'DONE', requiresPhotoProof: false,
  }});

  // Projecto 8 — MCel 5G
  await prisma.task.create({ data: {
    title: 'Montagem do Stage de Activação no Mall', contextType: 'PROJECT', contextId: pj8.id,
    assigneeId: U['pm2@gb.co.mz'].id, dueDate: daysAgo(-14),
    priority: 'HIGH', status: 'IN_PROGRESS', requiresPhotoProof: true,
  }});
  await prisma.task.create({ data: {
    title: 'Testes de Conectividade 5G com Equipa MCel', contextType: 'PROJECT', contextId: pj8.id,
    assigneeId: U['pm2@gb.co.mz'].id, dueDate: daysAgo(-10),
    priority: 'URGENT', status: 'TODO', requiresPhotoProof: false,
  }});

  // Projecto 9 — FIMoZA planeado
  await prisma.task.create({ data: {
    title: 'Reconhecimento do Local — Praça da Independência', contextType: 'PROJECT', contextId: pj9.id,
    assigneeId: U['pm2@gb.co.mz'].id, dueDate: daysAgo(30),
    priority: 'HIGH', status: 'TODO', requiresPhotoProof: true,
    description: 'Verificar pontos de energia, dimensões do palco e logística de acesso.',
  }});
  await prisma.task.create({ data: {
    title: 'Contacto com Câmara Municipal para Licença de Evento', contextType: 'PROJECT', contextId: pj9.id,
    assigneeId: U['ops@gb.co.mz'].id, dueDate: daysAgo(45),
    priority: 'URGENT', status: 'TODO', requiresPhotoProof: false,
  }});

  // Tarefas no contexto de Leads
  await prisma.task.create({ data: {
    title: 'Envio de Proposta Actualizada ao Greenbush', contextType: 'LEAD', contextId: ld2.id,
    assigneeId: U['sales@gb.co.mz'].id, dueDate: daysAgo(3),
    priority: 'HIGH', status: 'IN_PROGRESS', requiresPhotoProof: false,
  }});
  await prisma.task.create({ data: {
    title: 'Qualificar Orçamento BACI — Reunião de Seguimento', contextType: 'LEAD', contextId: ld4.id,
    assigneeId: U['sales@gb.co.mz'].id, dueDate: daysAgo(5),
    priority: 'MEDIUM', status: 'TODO', requiresPhotoProof: false,
  }});
  // Tarefa em atraso (sem data futura)
  await prisma.task.create({ data: {
    title: 'Follow-up MCel Roadshow — Aprovação Executiva', contextType: 'LEAD', contextId: ld5.id,
    assigneeId: U['sales@gb.co.mz'].id, dueDate: daysAgo(-5),
    priority: 'URGENT', status: 'TODO', requiresPhotoProof: false,
    description: 'Já está atrasada — aguarda resposta do conselho executivo da MCel.',
  }});

  // ── 16. Facturas ──────────────────────────────────────────────────────────

  await prisma.invoice.createMany({ data: [
    { projectId: pj7.id, clientId: cSparktech.id, type: 'INVOICE', amountMzn: 611_325, issuedAt: daysAgo(-60), fileUrl: 'https://storage.greenbush.co.mz/invoices/FT-2026-0001.pdf' },
    { projectId: pj7.id, clientId: cSparktech.id, type: 'RECEIPT', amountMzn: 305_662, issuedAt: daysAgo(-58), fileUrl: 'https://storage.greenbush.co.mz/receipts/RE-2026-0001.pdf' },
    { projectId: pj1.id, clientId: cSparktech.id, type: 'INVOICE', amountMzn: 750_000, issuedAt: startOfMonth(-11), fileUrl: 'https://storage.greenbush.co.mz/invoices/FT-2025-0001.pdf' },
    { projectId: pj1.id, clientId: cSparktech.id, type: 'RECEIPT', amountMzn: 750_000, issuedAt: startOfMonth(-10), fileUrl: 'https://storage.greenbush.co.mz/receipts/RE-2025-0001.pdf' },
    { projectId: pj4.id, clientId: cFIMOZA.id,    type: 'INVOICE', amountMzn: 1_800_000, issuedAt: startOfMonth(-5), fileUrl: 'https://storage.greenbush.co.mz/invoices/FT-2025-0004.pdf' },
    { projectId: pj5.id, clientId: cMinEd.id,     type: 'INVOICE', amountMzn: 950_000, issuedAt: startOfMonth(-3), fileUrl: 'https://storage.greenbush.co.mz/invoices/FT-2026-0002.pdf' },
    { projectId: pj8.id, clientId: cMCel.id,      type: 'INVOICE', amountMzn: 490_000, issuedAt: daysAgo(-25), fileUrl: 'https://storage.greenbush.co.mz/invoices/FT-2026-0003.pdf' },
  ]});

  // ── 17. Formulário de briefing ─────────────────────────────────────────────

  const fBriefing = await prisma.dynamicForm.create({ data: {
    name: 'Formulário de Briefing Inicial',
    schema: { fields: [
      { name: 'eventName', type: 'text', label: 'Nome do Evento', required: true },
      { name: 'expectedGuests', type: 'number', label: 'N.º de Convidados', required: true },
      { name: 'requirements', type: 'textarea', label: 'Exigências Técnicas' },
    ]},
    active: true,
  }});
  await prisma.formResponse.create({ data: {
    formId: fBriefing.id, clientId: cSparktech.id, projectId: pj7.id,
    data: { eventName: 'Gala Sparktech 2026', expectedGuests: 150, requirements: 'Painel LED de fundo de palco e iluminação cénica.' },
    submittedAt: daysAgo(-65),
  }});

  // ── 18. Notificações ──────────────────────────────────────────────────────

  await prisma.notification.createMany({ data: [
    { userId: U['pm1@gb.co.mz'].id, title: 'Novo Projecto Atribuído', message: 'Foi-lhe atribuído o projecto Gala Sparktech 2026.', type: 'LEAD_ASSIGNED' },
    { userId: U['pm2@gb.co.mz'].id, title: 'Novo Projecto Atribuído', message: 'Foi-lhe atribuído o projecto Activação MCel 5G.', type: 'LEAD_ASSIGNED' },
    { userId: U['ops@gb.co.mz'].id,  title: 'Conflito de Equipamento', message: 'Line Array alocado em simultâneo a dois projectos em Agosto.', type: 'EQUIPMENT_CONFLICT' },
    { userId: U['sales@gb.co.mz'].id, title: 'Proposta Aceite', message: 'Proposta PROP-2026-0001 aceite pela Sparktech.', type: 'PROPOSAL_ACCEPTED' },
    { userId: U['sales@gb.co.mz'].id, title: 'Tarefa em Atraso', message: 'Follow-up MCel está atrasado. Verificar urgentemente.', type: 'TASK_OVERDUE' },
  ]});

  // ── 19. Auditoria ──────────────────────────────────────────────────────────

  await prisma.auditLog.createMany({ data: [
    { userId: U['sales@gb.co.mz'].id, entityType: 'Lead', entityId: ld1.id, action: 'UPDATE', oldValues: { status: 'NEGOTIATION' }, newValues: { status: 'CONVERTED' } },
    { userId: U['director@gb.co.mz'].id, entityType: 'Project', entityId: pj7.id, action: 'UPDATE', oldValues: { lifecycleStatus: 'PLANNED' }, newValues: { lifecycleStatus: 'IN_PROGRESS' } },
    { userId: U['sales@gb.co.mz'].id, entityType: 'Proposal', entityId: pr1.id, action: 'UPDATE', oldValues: { status: 'ENVIADA' }, newValues: { status: 'APROVADA' } },
  ]});

  console.info('[seed-complete] Concluído com sucesso! ✓');
  console.info('');
  console.info('  Utilizadores criados (password: ChangeMe123!):');
  console.info('  ─────────────────────────────────────────────────────────');
  console.info('  admin@gb.co.mz       → Super Admin');
  console.info('  director@gb.co.mz    → Director Geral');
  console.info('  sales@gb.co.mz       → Sales Manager');
  console.info('  finance@gb.co.mz     → Finance Manager');
  console.info('  ops@gb.co.mz         → Operations Manager');
  console.info('  pm1@gb.co.mz         → Project Manager 1');
  console.info('  pm2@gb.co.mz         → Project Manager 2');
  console.info('  hr@gb.co.mz          → HR Manager');
  console.info('  auditor@gb.co.mz     → Auditor');
  console.info('  ─────────────────────────────────────────────────────────');
  console.info('  Dados criados:');
  console.info('  • 8 clientes, 10 leads, 8 propostas, 10 projectos');
  console.info('  • 7 staff, 12 tarefas, 3 fornecedores, 9 itens catálogo');
  console.info('  • Dados distribuídos pelos últimos 11 meses');
}
export default seedComplete;
