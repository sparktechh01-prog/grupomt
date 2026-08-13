import type { Subcategory } from "../_components/SupplierForm";

export interface Supplier {
  id: string;
  name: string;
  nuit?: string;
  contactName?: string;
  email?: string;
  phone?: string;
  subcategories: Subcategory[];
  notes?: string;
}

export const MOCK_SUPPLIERS: Supplier[] = [
  {
    id: "1",
    name: "SoundPro Moçambique",
    nuit: "400123456",
    contactName: "Hélder Mussa",
    email: "helder@soundpro.co.mz",
    phone: "+258 84 123 4567",
    subcategories: ["AV"],
    notes:
      "Fornecedor principal de som e iluminação. Disponível com 48h de antecedência.",
  },
  {
    id: "2",
    name: "Tendas & Estruturas Lda",
    nuit: "400234567",
    contactName: "Filomena Cossa",
    email: "filomena@tendas.co.mz",
    phone: "+258 82 987 6543",
    subcategories: ["LOGISTICS", "DECORATION"],
    notes: "Especialistas em tendas para eventos ao ar livre.",
  },
  {
    id: "3",
    name: "Catering Maputo",
    nuit: "400345678",
    contactName: "António Chirindza",
    email: "geral@cateringmaputo.com",
    phone: "+258 86 555 0001",
    subcategories: ["CATERING"],
    notes: undefined,
  },
  {
    id: "4",
    name: "GraphicArts Studio",
    nuit: "400456789",
    contactName: "Rute Nhaca",
    email: "rute@graphicarts.mz",
    phone: "+258 84 222 3344",
    subcategories: ["GRAPHICS"],
    notes: "Impressão grande formato e sinalética.",
  },
  {
    id: "5",
    name: "TransEvento",
    nuit: "400567890",
    contactName: "João Bila",
    email: "joao@transevento.co.mz",
    phone: "+258 82 444 7788",
    subcategories: ["LOGISTICS"],
    notes: "Transporte de equipamentos e pessoal.",
  },
  {
    id: "6",
    name: "Decor Events Moz",
    nuit: "400678901",
    contactName: "Sónia Machava",
    email: "sonia@decorevents.mz",
    phone: "+258 86 333 9900",
    subcategories: ["DECORATION"],
    notes: "Decoração floral e cenografia para eventos de gala.",
  },
  {
    id: "7",
    name: "AV Masters",
    nuit: "400789012",
    contactName: "Pedro Tembe",
    email: "pedro@avmasters.co.mz",
    phone: "+258 84 777 1122",
    subcategories: ["AV", "GRAPHICS"],
    notes: undefined,
  },
  {
    id: "8",
    name: "Logística Total",
    nuit: "400890123",
    contactName: "Maria Sitoe",
    email: "maria@logisticatotal.mz",
    phone: "+258 82 111 5566",
    subcategories: ["LOGISTICS"],
    notes: "Armazenamento e distribuição de materiais de evento.",
  },
  {
    id: "9",
    name: "Print & Go",
    nuit: "400901234",
    contactName: "Armindo Guambe",
    email: "armindo@printandgo.co.mz",
    phone: "+258 86 888 2233",
    subcategories: ["GRAPHICS"],
    notes: "Entrega em 24h para tiragens até 500 unidades.",
  },
  {
    id: "10",
    name: "Sabores de Moçambique",
    nuit: "401012345",
    contactName: "Eunice Nuvunga",
    email: "eunice@saboresmoz.com",
    phone: "+258 84 999 4455",
    subcategories: ["CATERING"],
    notes: undefined,
  },
  {
    id: "11",
    name: "TechStage",
    nuit: "401123456",
    contactName: "Daniel Macamo",
    email: "daniel@techstage.mz",
    phone: "+258 82 666 8899",
    subcategories: ["AV", "LOGISTICS"],
    notes: "Palcos e estruturas metálicas.",
  },
  {
    id: "12",
    name: "Flowers & More",
    nuit: "401234567",
    contactName: "Graça Mondlane",
    email: "graca@flowersmore.co.mz",
    phone: "+258 86 444 1100",
    subcategories: ["DECORATION", "CATERING"],
    notes: "Decoração floral e buffet de aperitivos.",
  },
];
