import { PrismaClient } from '../src/generated/prisma/client';
import { hashPassword } from 'better-auth/crypto';
import { nextSequenceNumber, formatProjectCode } from '../src/common/sequence';

/**
 * Dados de desenvolvimento para exercitar o sistema com algo próximo do real:
 * o Grupo M&T, as suas quatro empresas (Mapa Funcional §02, capa do
 * documento), um utilizador por papel-chave da matriz §23, e um projecto
 * demonstrativo — a própria obra usada como exemplo ao longo do documento
 * (§05.2): Reabilitação das Infraestruturas do Hospital Distrital de
 * Vilankulo.
 *
 * Nunca correr contra produção — ver seeds/seed.production.note.md regra 2
 * ("nunca versionar dados pessoais reais nem senhas demo"). Bloqueado
 * explicitamente abaixo, não só documentado.
 *
 * Idempotente: verifica pela NUIT da primeira empresa: se já existir, assume
 * que o lote de demo já foi semeado e não repete nada.
 */
export async function seedDemo(prisma: PrismaClient): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      '[seed-demo] Recusado: NODE_ENV=production. Dados de demonstração nunca correm contra produção.',
    );
  }

  const EMPREENDIMENTOS_NUIT = '400123456';
  const existing = await prisma.company.findUnique({
    where: { nuit: EMPREENDIMENTOS_NUIT },
  });
  if (existing) {
    console.info('[seed-demo] Grupo M&T já semeado. Ignorando.');
    return;
  }

  const password = process.env.SEED_DEMO_PASSWORD || 'Demo123!';
  const hashed = await hashPassword(password);

  console.info('[seed-demo] A semear Grupo M&T, empresas, utilizadores e projecto de demonstração...');

  const group = await prisma.group.create({ data: { name: 'Grupo M&T' } });

  // As quatro empresas do grupo (capa do Mapa Funcional).
  const [empreendimentos, servicos, maguta, mbeteti] = await Promise.all([
    prisma.company.create({
      data: {
        groupId: group.id,
        legalName: 'M&T Empreendimentos, Lda',
        shortName: 'M&T Empreendimentos',
        nuit: EMPREENDIMENTOS_NUIT,
        address: 'Maputo, Moçambique',
        taxRegime: 'NORMAL',
        baseCurrency: 'MZN',
      },
    }),
    prisma.company.create({
      data: {
        groupId: group.id,
        legalName: 'M&T Serviços, Lda',
        shortName: 'M&T Serviços',
        nuit: '400123457',
        address: 'Maputo, Moçambique',
        taxRegime: 'NORMAL',
        baseCurrency: 'MZN',
      },
    }),
    prisma.company.create({
      data: {
        groupId: group.id,
        legalName: 'Maguta Construções, Lda',
        shortName: 'Maguta Construções',
        nuit: '400123458',
        address: 'Maputo, Moçambique',
        taxRegime: 'NORMAL',
        baseCurrency: 'MZN',
      },
    }),
    prisma.company.create({
      data: {
        groupId: group.id,
        legalName: 'Mbeteti Construções, Lda',
        shortName: 'Mbeteti Construções',
        nuit: '400123459',
        address: 'Maputo, Moçambique',
        taxRegime: 'NORMAL',
        baseCurrency: 'MZN',
      },
    }),
  ]);
  const companies = [empreendimentos, servicos, maguta, mbeteti];

  // Um utilizador por papel-chave (§23) — não os 16, um subconjunto
  // representativo da hierarquia grupo -> empresa -> projecto.
  const PESSOAS: {
    nome: string;
    email: string;
    papelKey: string;
    empresas: string[]; // shortNames — Direcção Geral vê as quatro
  }[] = [
    {
      nome: 'Ana Machava',
      email: 'ana.machava@grupomt.demo',
      papelKey: 'DIRECCAO_GERAL',
      empresas: ['M&T Empreendimentos', 'M&T Serviços', 'Maguta Construções', 'Mbeteti Construções'],
    },
    {
      nome: 'Carlos Nhantumbo',
      email: 'carlos.nhantumbo@grupomt.demo',
      papelKey: 'DIRECCAO_TECNICA',
      empresas: ['M&T Empreendimentos'],
    },
    {
      nome: 'Filipa Cossa',
      email: 'filipa.cossa@grupomt.demo',
      papelKey: 'GESTOR_PROJECTO',
      empresas: ['M&T Empreendimentos'],
    },
    {
      nome: 'Ivo Massingue',
      email: 'ivo.massingue@grupomt.demo',
      papelKey: 'ENGENHEIRO_OBRA',
      empresas: ['M&T Empreendimentos'],
    },
    {
      nome: 'Salomão Zunguza',
      email: 'salomao.zunguza@grupomt.demo',
      papelKey: 'ORCAMENTISTA',
      empresas: ['M&T Empreendimentos'],
    },
    {
      nome: 'Ruth Matsinhe',
      email: 'ruth.matsinhe@grupomt.demo',
      papelKey: 'GESTOR_LOGISTICA',
      empresas: ['M&T Empreendimentos'],
    },
    {
      nome: 'Nelson Chissano',
      email: 'nelson.chissano@grupomt.demo',
      papelKey: 'GESTOR_RH',
      empresas: ['M&T Serviços'],
    },
    {
      nome: 'Ondina Uamusse',
      email: 'ondina.uamusse@grupomt.demo',
      papelKey: 'FIEL_ARMAZEM_CENTRAL',
      empresas: ['M&T Empreendimentos'],
    },
  ];

  const papeis = await prisma.papel.findMany({
    where: { key: { in: PESSOAS.map((p) => p.papelKey) } },
  });
  const papelIdPorKey = new Map(papeis.map((p) => [p.key, p.id]));
  const companyIdPorNome = new Map(companies.map((c) => [c.shortName, c.id]));

  const usuarios = new Map<string, string>(); // email -> userId

  for (const pessoa of PESSOAS) {
    const papelId = papelIdPorKey.get(pessoa.papelKey);
    if (!papelId) {
      throw new Error(
        `[seed-demo] Papel '${pessoa.papelKey}' não encontrado — corra seedRbac antes de seedDemo.`,
      );
    }

    const user = await prisma.user.create({
      data: {
        name: pessoa.nome,
        email: pessoa.email,
        emailVerified: true,
        role: pessoa.papelKey === 'DIRECCAO_GERAL' ? 'DIRECTOR' : 'PROJECT_MANAGER',
        status: 'ACTIVE',
        mustChangePassword: false,
      },
    });
    usuarios.set(pessoa.email, user.id);

    await prisma.account.create({
      data: {
        userId: user.id,
        accountId: pessoa.email,
        providerId: 'credential',
        password: hashed,
      },
    });

    for (const nomeEmpresa of pessoa.empresas) {
      const companyId = companyIdPorNome.get(nomeEmpresa);
      if (!companyId) continue;

      // CompanyMembership — o que CompanyContextGuard verifica ao seleccionar
      // a empresa (POST /api/v1/companies/:id/select).
      await prisma.companyMembership.create({
        data: {
          userId: user.id,
          companyId,
          role: 'MEMBER',
          criadoPor: user.id,
        },
      });

      // AtribuicaoAcesso — o que PermissionGuard/ScopeGuard verificam depois
      // da empresa seleccionada (§3.2/§23).
      await prisma.atribuicaoAcesso.create({
        data: {
          userId: user.id,
          companyId,
          papelId,
          ambitoTipo: 'EMPRESA',
          concedidoPor: user.id, // auto-concedido em dados de demonstração
        },
      });
    }
  }

  // Projecto de demonstração — a própria obra usada como exemplo em §05.2.
  const gestorId = usuarios.get('filipa.cossa@grupomt.demo')!;
  const n = await nextSequenceNumber(prisma, empreendimentos.id, 'PROJ');
  await prisma.projecto.create({
    data: {
      companyId: empreendimentos.id,
      codigo: formatProjectCode(n),
      designacao: 'Reabilitação das Infraestruturas do Hospital Distrital de Vilankulo',
      donoObra: 'Ministério da Saúde',
      financiador: 'Banco Mundial',
      fiscalizacao: 'Fiscalização Técnica Independente, Lda',
      tipo: 'EMPREITADA_PUBLICA',
      localizacao: 'Vilankulo, Inhambane',
      valorContratado: '48500000.0000',
      percentagemAdiantamento: '20',
      percentagemContingencias: '10',
      taxaIva: '16',
      prazoDias: 540,
      estado: 'PLANEAMENTO',
      gestorProjectoId: gestorId,
      periodoGarantiaMeses: 12,
      criadoPor: gestorId,
      actualizadoPor: gestorId,
    },
  });

  console.info(
    `[seed-demo] Concluído: 1 grupo, ${companies.length} empresas, ${PESSOAS.length} utilizadores, 1 projecto. Password de demonstração: '${password}'.`,
  );
}

export default seedDemo;
