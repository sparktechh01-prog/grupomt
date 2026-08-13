// Feriados nacionais de Moçambique — todos de data fixa (sem feriados móveis
// associados à Páscoa no calendário oficial moçambicano).
const MZ_HOLIDAYS: { month: number; day: number; name: string }[] = [
  { month: 1, day: 1, name: "Ano Novo" },
  { month: 2, day: 3, name: "Dia dos Heróis Moçambicanos" },
  { month: 4, day: 7, name: "Dia da Mulher Moçambicana" },
  { month: 5, day: 1, name: "Dia Mundial do Trabalhador" },
  { month: 6, day: 25, name: "Dia da Independência Nacional" },
  { month: 9, day: 7, name: "Dia da Vitória" },
  { month: 9, day: 25, name: "Dia das Forças Armadas de Libertação Nacional" },
  { month: 10, day: 4, name: "Dia da Paz e Reconciliação" },
  { month: 12, day: 25, name: "Dia da Família / Natal" },
];

export interface Holiday {
  date: string; // YYYY-MM-DD
  name: string;
}

export function getMzHolidays(year: number): Holiday[] {
  return MZ_HOLIDAYS.map((h) => ({
    date: `${year}-${String(h.month).padStart(2, "0")}-${String(h.day).padStart(2, "0")}`,
    name: h.name,
  }));
}

export function getMzHolidaysInRange(
  startYear: number,
  endYear: number,
): Holiday[] {
  const years = [];
  for (let y = startYear; y <= endYear; y++) years.push(y);
  return years.flatMap(getMzHolidays);
}
