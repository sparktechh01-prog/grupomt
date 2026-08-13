export type CommunicationChannel =
  | "EMAIL"
  | "WHATSAPP"
  | "PHONE"
  | "MEETING"
  | "OTHER";
export type LeadTemperature = "COLD" | "WARM" | "HOT";
export type LeadStatus =
  | "NEW"
  | "QUALIFYING"
  | "NEGOTIATION"
  | "CONVERTED"
  | "LOST"
  | "CANCELLED";
export type ProjectCategory = "EVENTO" | "BRANDING";

export interface ClientTag {
  id: string;
  name: string;
}

export interface FutureBriefing {
  id: string;
  description: string;
  estimatedBudgetMzn?: number;
  temperature: LeadTemperature;
  createdAt: string;
}

export interface CommunicationLog {
  id: string;
  channel: CommunicationChannel;
  summary: string;
  occurredAt: string;
  recordedBy?: string;
}

export interface ClientLead {
  id: string;
  code: string;
  eventName: string;
  category: ProjectCategory;
  status: LeadStatus;
  createdAt: string;
}

export interface Client {
  id: string;
  name: string;
  company?: string;
  nuit?: string;
  email: string;
  phone?: string;
  notes?: string;
  lastContactAt?: string;
  conversionRatePct?: number;
  lowConversionAlert: boolean;
  tags: ClientTag[];
  leads: ClientLead[];
  futureBriefings: FutureBriefing[];
  communications: CommunicationLog[];
  createdAt: string;
}

export const MOCK_CLIENTS: Client[] = [
  {
    id: "cl1",
    name: "Ana Paula Machava",
    company: "Cervejas de Moçambique",
    nuit: "400111222",
    email: "anamachava@cdm.co.mz",
    phone: "+258 84 111 2233",
    notes: "Cliente preferencial. Evento anual de gala em Março.",
    lastContactAt: "2025-06-28",
    conversionRatePct: 80,
    lowConversionAlert: false,
    tags: [
      { id: "t1", name: "Gala" },
      { id: "t2", name: "Corporativo" },
    ],
    leads: [
      {
        id: "l1",
        code: "PED-2025-001",
        eventName: "Gala CDM 2025",
        category: "EVENTO",
        status: "CONVERTED",
        createdAt: "2025-02-10",
      },
      {
        id: "l2",
        code: "PED-2025-008",
        eventName: "Gala CDM 2026",
        category: "EVENTO",
        status: "QUALIFYING",
        createdAt: "2025-06-15",
      },
    ],
    futureBriefings: [
      {
        id: "fb1",
        description:
          "Evento de fim de ano para colaboradores — previsão Dezembro 2025",
        estimatedBudgetMzn: 2500000,
        temperature: "HOT",
        createdAt: "2025-06-20",
      },
    ],
    communications: [
      {
        id: "cm1",
        channel: "MEETING",
        summary:
          "Reunião de briefing para Gala 2026. Cliente confirmou data e local.",
        occurredAt: "2025-06-28",
        recordedBy: "Fátima Sitoe",
      },
      {
        id: "cm2",
        channel: "WHATSAPP",
        summary: "Confirmação de pagamento da primeira tranche da Gala 2025.",
        occurredAt: "2025-03-05",
        recordedBy: "Carlos Nhantumbo",
      },
    ],
    createdAt: "2024-11-01",
  },
  {
    id: "cl2",
    name: "João Bernardo Tembe",
    company: "AIMO",
    nuit: "400222333",
    email: "jtembe@aimo.org.mz",
    phone: "+258 82 222 3344",
    notes: "Associação industrial. Conferência anual em Junho.",
    lastContactAt: "2025-06-10",
    conversionRatePct: 66,
    lowConversionAlert: false,
    tags: [
      { id: "t3", name: "Conferência" },
      { id: "t2", name: "Corporativo" },
    ],
    leads: [
      {
        id: "l3",
        code: "PED-2025-004",
        eventName: "Conferência AIMO 2025",
        category: "EVENTO",
        status: "CONVERTED",
        createdAt: "2025-04-01",
      },
    ],
    futureBriefings: [],
    communications: [
      {
        id: "cm3",
        channel: "EMAIL",
        summary: "Envio de proposta técnica e financeira para conferência.",
        occurredAt: "2025-05-15",
        recordedBy: "Fátima Sitoe",
      },
    ],
    createdAt: "2024-12-05",
  },
  {
    id: "cl3",
    name: "Rita Guiamba",
    company: "Sasol Moçambique",
    nuit: "400333444",
    email: "rguiamba@sasol.co.mz",
    phone: "+258 86 333 4455",
    notes: undefined,
    lastContactAt: "2025-07-02",
    conversionRatePct: 33,
    lowConversionAlert: true,
    tags: [{ id: "t4", name: "Workshop" }],
    leads: [
      {
        id: "l4",
        code: "PED-2025-007",
        eventName: "Workshop Sasol",
        category: "EVENTO",
        status: "NEW",
        createdAt: "2025-07-01",
      },
      {
        id: "l5",
        code: "PED-2024-015",
        eventName: "Sessão de formação",
        category: "EVENTO",
        status: "LOST",
        createdAt: "2024-09-10",
      },
      {
        id: "l6",
        code: "PED-2024-008",
        eventName: "Team building 2024",
        category: "EVENTO",
        status: "CONVERTED",
        createdAt: "2024-05-20",
      },
    ],
    futureBriefings: [
      {
        id: "fb2",
        description: "Possível branding de materiais internos para 2026",
        estimatedBudgetMzn: 800000,
        temperature: "COLD",
        createdAt: "2025-06-30",
      },
    ],
    communications: [
      {
        id: "cm4",
        channel: "PHONE",
        summary:
          "Chamada de seguimento sobre pedido Workshop. Cliente pediu proposta até dia 10.",
        occurredAt: "2025-07-02",
        recordedBy: "Carlos Nhantumbo",
      },
    ],
    createdAt: "2024-04-15",
  },
  {
    id: "cl4",
    name: "Dinis Mucavel",
    company: "Samsung Moçambique",
    nuit: undefined,
    email: "dmucavel@samsung.co.mz",
    phone: "+258 84 444 5566",
    notes: "Lançamentos de produto. Exige alta qualidade audiovisual.",
    lastContactAt: "2025-05-20",
    conversionRatePct: 100,
    lowConversionAlert: false,
    tags: [
      { id: "t5", name: "Lançamento" },
      { id: "t2", name: "Corporativo" },
    ],
    leads: [
      {
        id: "l7",
        code: "PED-2025-003",
        eventName: "Lançamento Galaxy S25",
        category: "EVENTO",
        status: "CONVERTED",
        createdAt: "2025-03-20",
      },
    ],
    futureBriefings: [
      {
        id: "fb3",
        description: "Lançamento de novo modelo previsto para Q4 2025",
        estimatedBudgetMzn: 3000000,
        temperature: "WARM",
        createdAt: "2025-05-18",
      },
    ],
    communications: [
      {
        id: "cm5",
        channel: "MEETING",
        summary: "Reunião de debriefing pós-evento. Cliente muito satisfeito.",
        occurredAt: "2025-05-20",
        recordedBy: "Berta Nuvunga",
      },
    ],
    createdAt: "2025-01-10",
  },
  {
    id: "cl5",
    name: "Esperança Nuvunga",
    company: undefined,
    nuit: undefined,
    email: "esperanca.nuvunga@gmail.com",
    phone: "+258 82 555 6677",
    notes: "Cliente individual. Casamento em Setembro 2025.",
    lastContactAt: "2025-06-05",
    conversionRatePct: 50,
    lowConversionAlert: false,
    tags: [{ id: "t6", name: "Casamento" }],
    leads: [
      {
        id: "l8",
        code: "PED-2025-005",
        eventName: "Casamento Esperança & Mário",
        category: "EVENTO",
        status: "NEGOTIATION",
        createdAt: "2025-05-01",
      },
    ],
    futureBriefings: [],
    communications: [
      {
        id: "cm6",
        channel: "WHATSAPP",
        summary: "Cliente enviou lista de músicas e preferências de decoração.",
        occurredAt: "2025-06-05",
        recordedBy: "Fátima Sitoe",
      },
    ],
    createdAt: "2025-04-28",
  },
];
