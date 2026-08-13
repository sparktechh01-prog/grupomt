export type CatalogItemOwnership = "INTERNAL" | "EXTERNAL";
export type CatalogItemType = "SIMPLE" | "BUNDLE";
export type ExternalSubcategory =
  | "LOGISTICS"
  | "AV"
  | "DECORATION"
  | "CATERING"
  | "GRAPHICS";

export interface BundleChild {
  itemId: string;
  itemName: string;
  itemCode?: string;
  quantity: number;
}

export interface CatalogItem {
  id: string;
  code?: string;
  name: string;
  description?: string;
  ownership: CatalogItemOwnership;
  itemType: CatalogItemType;
  externalSubcategory?: ExternalSubcategory;
  supplierId?: string;
  supplierName?: string;
  baseCostMzn?: number;
  basePriceMzn?: number;
  unit: string;
  totalQuantity?: number;
  active: boolean;
  bundleChildren?: BundleChild[];
}

export const MOCK_CATALOG: CatalogItem[] = [
  // ── Internos simples ──────────────────────────────────────────────────
  {
    id: "i1",
    code: "INT-AV-001",
    name: "Moving Head Beam 230W",
    description:
      "Cabeça móvel beam 230W com efeitos prism e gobo. Stock de 8 unidades.",
    ownership: "INTERNAL",
    itemType: "SIMPLE",
    baseCostMzn: 5000,
    basePriceMzn: 12000,
    unit: "dia",
    totalQuantity: 8,
    active: true,
  },
  {
    id: "i2",
    code: "INT-AV-002",
    name: "Par LED RGBW 18x15W",
    ownership: "INTERNAL",
    itemType: "SIMPLE",
    baseCostMzn: 1500,
    basePriceMzn: 3500,
    unit: "dia",
    totalQuantity: 24,
    active: true,
  },
  {
    id: "i3",
    code: "INT-AV-003",
    name: "Coluna de som QSC K12.2",
    ownership: "INTERNAL",
    itemType: "SIMPLE",
    baseCostMzn: 2500,
    basePriceMzn: 6000,
    unit: "dia",
    totalQuantity: 6,
    active: true,
  },
  {
    id: "i4",
    code: "INT-AV-004",
    name: "Subwoofer QSC KSub",
    ownership: "INTERNAL",
    itemType: "SIMPLE",
    baseCostMzn: 3000,
    basePriceMzn: 7000,
    unit: "dia",
    totalQuantity: 4,
    active: true,
  },
  {
    id: "i5",
    code: "INT-LOG-001",
    name: "Truss Alumínio 3m",
    ownership: "INTERNAL",
    itemType: "SIMPLE",
    baseCostMzn: 800,
    basePriceMzn: 2000,
    unit: "dia",
    totalQuantity: 20,
    active: true,
  },
  {
    id: "i6",
    code: "INT-LOG-002",
    name: "Mesa de Mistura Yamaha CL5",
    description: "Console digital 72 canais.",
    ownership: "INTERNAL",
    itemType: "SIMPLE",
    baseCostMzn: 8000,
    basePriceMzn: 18000,
    unit: "dia",
    totalQuantity: 2,
    active: true,
  },
  {
    id: "i7",
    code: "INT-GFX-001",
    name: "Plotter de impressão A0",
    ownership: "INTERNAL",
    itemType: "SIMPLE",
    baseCostMzn: 3500,
    basePriceMzn: 8000,
    unit: "dia",
    totalQuantity: 1,
    active: false,
  },

  // ── Internos bundle ───────────────────────────────────────────────────
  {
    id: "b1",
    code: "BDL-AV-001",
    name: "Pacote Som Básico (até 200 pax)",
    description:
      "2× coluna K12.2 + 1× subwoofer KSub + mesa de mistura. Indicado para salas e eventos corporativos pequenos.",
    ownership: "INTERNAL",
    itemType: "BUNDLE",
    baseCostMzn: 9000,
    basePriceMzn: 22000,
    unit: "dia",
    active: true,
    bundleChildren: [
      {
        itemId: "i3",
        itemName: "Coluna de som QSC K12.2",
        itemCode: "INT-AV-003",
        quantity: 2,
      },
      {
        itemId: "i4",
        itemName: "Subwoofer QSC KSub",
        itemCode: "INT-AV-004",
        quantity: 1,
      },
      {
        itemId: "i6",
        itemName: "Mesa de Mistura Yamaha CL5",
        itemCode: "INT-AV-004",
        quantity: 1,
      },
    ],
  },
  {
    id: "b2",
    code: "BDL-AV-002",
    name: "Pacote Iluminação Gala",
    description:
      "12× Moving Head + 24× Par LED + estrutura truss. Pacote completo para galas e eventos de grande formato.",
    ownership: "INTERNAL",
    itemType: "BUNDLE",
    baseCostMzn: 45000,
    basePriceMzn: 110000,
    unit: "dia",
    active: true,
    bundleChildren: [
      {
        itemId: "i1",
        itemName: "Moving Head Beam 230W",
        itemCode: "INT-AV-001",
        quantity: 12,
      },
      {
        itemId: "i2",
        itemName: "Par LED RGBW 18x15W",
        itemCode: "INT-AV-002",
        quantity: 24,
      },
      {
        itemId: "i5",
        itemName: "Truss Alumínio 3m",
        itemCode: "INT-LOG-001",
        quantity: 8,
      },
    ],
  },

  // ── Externos ─────────────────────────────────────────────────────────
  {
    id: "e1",
    code: "EXT-AV-001",
    name: "Sistema de som completo (8h)",
    ownership: "EXTERNAL",
    itemType: "SIMPLE",
    externalSubcategory: "AV",
    supplierId: "1",
    supplierName: "SoundPro Moçambique",
    baseCostMzn: 45000,
    basePriceMzn: 90000,
    unit: "dia",
    active: true,
  },
  {
    id: "e2",
    code: "EXT-AV-002",
    name: "Mesa de mistura 32 canais",
    ownership: "EXTERNAL",
    itemType: "SIMPLE",
    externalSubcategory: "AV",
    supplierId: "1",
    supplierName: "SoundPro Moçambique",
    baseCostMzn: 12000,
    basePriceMzn: 24000,
    unit: "dia",
    active: true,
  },
  {
    id: "e3",
    code: "EXT-LOG-001",
    name: "Tenda 10×10m",
    ownership: "EXTERNAL",
    itemType: "SIMPLE",
    externalSubcategory: "LOGISTICS",
    supplierId: "2",
    supplierName: "Tendas & Estruturas Lda",
    baseCostMzn: 25000,
    basePriceMzn: 50000,
    unit: "dia",
    active: true,
  },
  {
    id: "e4",
    code: "EXT-DEC-001",
    name: "Decoração de entrada (floral)",
    ownership: "EXTERNAL",
    itemType: "SIMPLE",
    externalSubcategory: "DECORATION",
    supplierId: "2",
    supplierName: "Tendas & Estruturas Lda",
    baseCostMzn: 18000,
    basePriceMzn: 38000,
    unit: "evento",
    active: true,
  },
  {
    id: "e5",
    code: "EXT-CAT-001",
    name: "Buffet completo (por pessoa)",
    ownership: "EXTERNAL",
    itemType: "SIMPLE",
    externalSubcategory: "CATERING",
    supplierId: "3",
    supplierName: "Catering Maputo",
    baseCostMzn: 850,
    basePriceMzn: 1800,
    unit: "pax",
    active: true,
  },
  {
    id: "e6",
    code: "EXT-GFX-001",
    name: "Backdrop impressão digital",
    ownership: "EXTERNAL",
    itemType: "SIMPLE",
    externalSubcategory: "GRAPHICS",
    supplierId: "4",
    supplierName: "GraphicArts Studio",
    baseCostMzn: 8000,
    basePriceMzn: 16000,
    unit: "un",
    active: false,
  },
  {
    id: "e7",
    code: "EXT-AV-010",
    name: "Ecrã LED 4×3m",
    ownership: "EXTERNAL",
    itemType: "SIMPLE",
    externalSubcategory: "AV",
    supplierId: "7",
    supplierName: "AV Masters",
    baseCostMzn: 60000,
    basePriceMzn: 120000,
    unit: "dia",
    active: true,
  },
];

export const SUBCATEGORY_LABEL: Record<ExternalSubcategory, string> = {
  LOGISTICS: "Logística",
  AV: "Audiovisual",
  DECORATION: "Decoração",
  CATERING: "Catering",
  GRAPHICS: "Gráficos",
};
