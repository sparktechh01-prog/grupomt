export type ProjectStatus = "PLANNED" | "ONGOING" | "COMPLETED" | "CANCELLED";
export type ProjectCategory = "EVENTO" | "BRANDING";

export interface Project {
  id: string;
  name: string;
  client: string;
  category: ProjectCategory;
  status: ProjectStatus;
  setupStartDate?: string;
  setupEndDate?: string;
  eventStartDate?: string;
  eventEndDate?: string;
  teardownStartDate?: string;
  teardownEndDate?: string;
  location?: string;
  totalValueMzn?: number;
}

export const STATUS_CONFIG: Record<
  ProjectStatus,
  { label: string; barClass: string; badgeClass: string }
> = {
  PLANNED: {
    label: "Planeado",
    barClass: "bg-blue-500",
    badgeClass: "bg-blue-50 text-blue-700",
  },
  ONGOING: {
    label: "Em curso",
    barClass: "bg-primary",
    badgeClass: "bg-primary/10 text-primary",
  },
  COMPLETED: {
    label: "Concluído",
    barClass: "bg-slate-400",
    badgeClass: "bg-slate-100 text-slate-500",
  },
  CANCELLED: {
    label: "Cancelado",
    barClass: "bg-red-400",
    badgeClass: "bg-red-50 text-red-500",
  },
};

export const MOCK_PROJECTS: Project[] = [
  {
    id: "p1",
    name: "Gala Anual BCI 2026",
    client: "BCI Banco",
    category: "EVENTO",
    status: "ONGOING",
    setupStartDate: "2026-07-10",
    setupEndDate: "2026-07-11",
    eventStartDate: "2026-07-12",
    eventEndDate: "2026-07-12",
    teardownStartDate: "2026-07-13",
    teardownEndDate: "2026-07-13",
    location: "Hotel Radisson Blu, Maputo",
    totalValueMzn: 850000,
  },
  {
    id: "p2",
    name: "Conferência MTN Digital Summit",
    client: "MTN Moçambique",
    category: "EVENTO",
    status: "COMPLETED",
    setupStartDate: "2026-07-04",
    setupEndDate: "2026-07-04",
    eventStartDate: "2026-07-05",
    eventEndDate: "2026-07-06",
    teardownStartDate: "2026-07-06",
    teardownEndDate: "2026-07-06",
    location: "Hotel Polana, Maputo",
    totalValueMzn: 620000,
  },
  {
    id: "p3",
    name: "Lançamento Produto Coca-Cola",
    client: "Coca-Cola SABCO",
    category: "EVENTO",
    status: "PLANNED",
    setupStartDate: "2026-07-17",
    setupEndDate: "2026-07-17",
    eventStartDate: "2026-07-18",
    eventEndDate: "2026-07-18",
    teardownStartDate: "2026-07-19",
    teardownEndDate: "2026-07-19",
    location: "Tunduru Gardens, Maputo",
    totalValueMzn: 420000,
  },
  {
    id: "p4",
    name: "Festival Maputo em Festa",
    client: "CMM – Conselho Municipal",
    category: "EVENTO",
    status: "PLANNED",
    setupStartDate: "2026-07-23",
    setupEndDate: "2026-07-24",
    eventStartDate: "2026-07-25",
    eventEndDate: "2026-07-27",
    teardownStartDate: "2026-07-28",
    teardownEndDate: "2026-07-28",
    location: "Praça dos Trabalhadores, Maputo",
    totalValueMzn: 1800000,
  },
  {
    id: "p5",
    name: "Casamento Almeida & Santos",
    client: "Família Almeida",
    category: "EVENTO",
    status: "PLANNED",
    eventStartDate: "2026-08-02",
    eventEndDate: "2026-08-02",
    teardownStartDate: "2026-08-03",
    teardownEndDate: "2026-08-03",
    location: "Quinta Vista Mar, Marracuene",
    totalValueMzn: 380000,
  },
  {
    id: "p6",
    name: "Workshop Liderança Vodacom",
    client: "Vodacom Moçambique",
    category: "EVENTO",
    status: "PLANNED",
    setupStartDate: "2026-07-14",
    setupEndDate: "2026-07-14",
    eventStartDate: "2026-07-15",
    eventEndDate: "2026-07-16",
    teardownStartDate: "2026-07-16",
    teardownEndDate: "2026-07-16",
    location: "Conference Centre, Maputo",
    totalValueMzn: 285000,
  },
  {
    id: "p7",
    name: "Gala da Saúde 2026",
    client: "Ministério da Saúde",
    category: "EVENTO",
    status: "COMPLETED",
    setupStartDate: "2026-06-27",
    setupEndDate: "2026-06-28",
    eventStartDate: "2026-06-29",
    eventEndDate: "2026-06-29",
    teardownStartDate: "2026-06-30",
    teardownEndDate: "2026-06-30",
    location: "Hotel Pestana Rovuma, Maputo",
    totalValueMzn: 760000,
  },
  {
    id: "p8",
    name: "Exposição Artistas Moçambicanos",
    client: "Ministério da Cultura",
    category: "BRANDING",
    status: "PLANNED",
    setupStartDate: "2026-08-08",
    setupEndDate: "2026-08-09",
    eventStartDate: "2026-08-10",
    eventEndDate: "2026-08-15",
    teardownStartDate: "2026-08-16",
    teardownEndDate: "2026-08-16",
    location: "Centro Cultural Franco-Moçambicano",
    totalValueMzn: 550000,
  },
  {
    id: "p9",
    name: "Gala Empresarial Standard Bank",
    client: "Standard Bank Moçambique",
    category: "EVENTO",
    status: "PLANNED",
    setupStartDate: "2026-07-10",
    setupEndDate: "2026-07-10",
    eventStartDate: "2026-07-11",
    eventEndDate: "2026-07-11",
    teardownStartDate: "2026-07-12",
    teardownEndDate: "2026-07-12",
    location: "Avenida Julius Nyerere, Maputo",
    totalValueMzn: 490000,
  },
];
