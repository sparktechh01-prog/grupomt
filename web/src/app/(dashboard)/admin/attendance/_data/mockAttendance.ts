export type AttendanceStatus =
  | "PRESENT"
  | "ABSENT_JUSTIFIED"
  | "ABSENT_UNJUSTIFIED";

export interface AttendanceRecord {
  id: string;
  staffId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  isWeekend: boolean;
  projectName?: string;
  overtimeHours?: number;
  notes?: string;
}

// ── Dias úteis (Seg-Sex) ──────────────────────────────────────────────────

const JUN: string[] = [
  "2026-06-01",
  "2026-06-02",
  "2026-06-03",
  "2026-06-04",
  "2026-06-05",
  "2026-06-08",
  "2026-06-09",
  "2026-06-10",
  "2026-06-11",
  "2026-06-12",
  "2026-06-15",
  "2026-06-16",
  "2026-06-17",
  "2026-06-18",
  "2026-06-19",
  "2026-06-22",
  "2026-06-23",
  "2026-06-24",
  "2026-06-25",
  "2026-06-26",
  "2026-06-29",
  "2026-06-30",
];

const JUL: string[] = [
  "2026-07-01",
  "2026-07-02",
  "2026-07-03",
  "2026-07-06",
  "2026-07-07",
  "2026-07-08",
];

const WDAYS = [...JUN, ...JUL];

type Ex = "J" | "U"; // Justified | Unjustified absence; omit = PRESENT

function build(
  staffId: string,
  exceptions: Partial<Record<string, Ex>> = {},
  overtime: Partial<Record<string, number>> = {},
  notes: Partial<Record<string, string>> = {},
  onlyDates?: string[],
): AttendanceRecord[] {
  const days = onlyDates ?? WDAYS;
  return days.map((date) => {
    const ex = exceptions[date];
    return {
      id: `att-${staffId}-${date}`,
      staffId,
      date,
      status:
        ex === "J"
          ? "ABSENT_JUSTIFIED"
          : ex === "U"
            ? "ABSENT_UNJUSTIFIED"
            : "PRESENT",
      isWeekend: false,
      overtimeHours: overtime[date],
      notes: notes[date],
    };
  });
}

// ── Registos ──────────────────────────────────────────────────────────────

export const MOCK_ATTENDANCE: AttendanceRecord[] = [
  // s1 — Carlos Nhantumbo (Director de produção)
  ...build(
    "s1",
    { "2026-06-15": "J" },
    { "2026-06-29": 3, "2026-07-06": 2, "2026-07-07": 4 },
    {
      "2026-06-29": "Gala da Saúde — coordenação",
      "2026-07-07": "Gala BCI — montagem",
    },
  ),

  // s2 — Fátima Sitoe (Gestora de projecto)
  ...build(
    "s2",
    { "2026-06-10": "J", "2026-06-11": "J", "2026-07-08": "J" },
    { "2026-06-29": 1 },
    {
      "2026-06-10": "Consulta médica",
      "2026-06-11": "Consulta médica (cont.)",
      "2026-07-08": "Assuntos familiares",
    },
  ),

  // s3 — Hélio Macuácua (Técnico de som — freelancer)
  ...build(
    "s3",
    {
      "2026-06-04": "U",
      "2026-06-12": "U",
      "2026-06-18": "J",
      "2026-06-25": "U",
      "2026-07-03": "J",
    },
    { "2026-06-29": 5, "2026-07-06": 3 },
    {
      "2026-06-29": "Gala da Saúde — técnico de som",
      "2026-06-18": "Formação externa",
    },
  ),

  // s4 — Lurdes Cossa (Técnica de iluminação — freelancer)
  ...build(
    "s4",
    { "2026-06-08": "J", "2026-06-24": "U", "2026-07-02": "U" },
    { "2026-06-29": 4, "2026-07-07": 2 },
    { "2026-06-29": "Gala da Saúde — iluminação" },
  ),

  // s5 — Mário Tembe (Coordenador de logística)
  ...build("s5", { "2026-06-22": "J" }, { "2026-06-29": 2, "2026-07-06": 1 }),

  // s6 — Sónia Guiamba (Designer gráfica)
  ...build(
    "s6",
    { "2026-06-17": "J", "2026-06-18": "J" },
    {},
    { "2026-06-17": "Licença anual", "2026-06-18": "Licença anual" },
  ),

  // s7 — Pedro Bila (Técnico audiovisual — inactivo, só Junho)
  ...build(
    "s7",
    {
      "2026-06-15": "U",
      "2026-06-16": "U",
      "2026-06-22": "U",
      "2026-06-23": "U",
      "2026-06-24": "U",
      "2026-06-25": "U",
      "2026-06-26": "U",
    },
    {},
    {},
    JUN,
  ),

  // s8 — Ana Chirindza (Assistente de produção)
  ...build(
    "s8",
    { "2026-06-05": "J" },
    { "2026-06-29": 1, "2026-07-07": 1 },
    { "2026-06-05": "Licença médica" },
  ),

  // s9 — Joaquim Mondlane (Motorista / Logística)
  ...build(
    "s9",
    {
      "2026-06-03": "U",
      "2026-06-09": "U",
      "2026-06-19": "J",
      "2026-07-01": "U",
    },
    { "2026-06-29": 2 },
  ),

  // s10 — Berta Nuvunga (Produtora executiva)
  ...build(
    "s10",
    { "2026-06-30": "J" },
    { "2026-06-29": 3, "2026-07-06": 2, "2026-07-07": 3, "2026-07-08": 1 },
    {
      "2026-06-29": "Gala da Saúde — coordenação geral",
      "2026-07-07": "Gala BCI — supervisão",
    },
  ),

  // s11 — Tomás Guambe (Técnico de vídeo — freelancer, chamado pontualmente)
  ...build(
    "s11",
    {},
    { "2026-06-29": 4, "2026-07-07": 3 },
    { "2026-06-29": "Gala da Saúde — vídeo", "2026-07-07": "Gala BCI — vídeo" },
    ["2026-06-29", "2026-07-01", "2026-07-07", "2026-07-08"],
  ),

  // s12 — Graça Machava (Assistente administrativa)
  ...build(
    "s12",
    { "2026-06-11": "J", "2026-07-03": "J" },
    {},
    { "2026-06-11": "Licença médica", "2026-07-03": "Assuntos pessoais" },
  ),
];
