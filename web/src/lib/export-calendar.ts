import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { CalendarProject } from "./projects-api";

const BRAND = { r: 32, g: 148, b: 60 } as const;
const INK = { r: 30, g: 41, b: 59 } as const;
const MUTED = { r: 100, g: 116, b: 139 } as const;
const BORDER = { r: 203, g: 213, b: 225 } as const;

function fmtDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso.slice(0, 10) + "T00:00:00");
  return d.toLocaleDateString("pt-MZ", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function fmtRange(
  start: string | null | undefined,
  end: string | null | undefined,
) {
  if (!start) return "—";
  const s = fmtDate(start);
  if (!end || start.slice(0, 10) === end.slice(0, 10)) return s;
  return `${s} – ${fmtDate(end)}`;
}

function projSortKey(p: CalendarProject) {
  return (p.setupStartDate ?? p.eventStartDate ?? p.createdAt).slice(0, 10);
}

async function loadLogo(): Promise<string | null> {
  try {
    const res = await fetch("/greenbush.png");
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function exportCalendarToPdf(
  projects: CalendarProject[],
  options: { periodLabel: string },
) {
  const sorted = [...projects].sort((a, b) =>
    projSortKey(a).localeCompare(projSortKey(b)),
  );
  const logo = await loadLogo();
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const tableStartY = 42;
  const generatedAt = new Date().toLocaleString("pt-MZ", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Header — logo da sidebar + título
  if (logo) {
    doc.addImage(logo, "PNG", margin, 8, 42, 11);
  }

  doc.setTextColor(INK.r, INK.g, INK.b);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Calendário de Projectos", pageW - margin, 12, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
  doc.setFontSize(9);
  doc.text(options.periodLabel, pageW - margin, 18, { align: "right" });

  doc.setDrawColor(BRAND.r, BRAND.g, BRAND.b);
  doc.setLineWidth(0.8);
  doc.line(margin, 24, pageW - margin, 24);

  doc.setFontSize(8);
  doc.text(
    `${sorted.length} projecto${sorted.length !== 1 ? "s" : ""}  ·  Gerado em ${generatedAt}`,
    margin,
    32,
  );

  autoTable(doc, {
    startY: tableStartY,
    margin: { left: margin, right: margin, bottom: 18 },
    head: [
      [
        "Projecto",
        "Cliente",
        "Categoria",
        "Montagem",
        "Evento",
        "Desmontagem",
        "Local",
      ],
    ],
    body: sorted.map((p) => [
      p.name,
      p.client?.company ?? p.client?.name ?? "—",
      p.category === "EVENTO" ? "Evento" : "Branding",
      fmtRange(p.setupStartDate, p.setupEndDate),
      fmtRange(p.eventStartDate, p.eventEndDate),
      fmtRange(p.teardownStartDate, p.teardownEndDate),
      p.location ?? "—",
    ]),
    styles: {
      fontSize: 8,
      cellPadding: { top: 3, bottom: 3, left: 3.5, right: 3.5 },
      textColor: [INK.r, INK.g, INK.b],
      lineColor: [BORDER.r, BORDER.g, BORDER.b],
      lineWidth: 0.15,
      overflow: "linebreak",
      valign: "middle",
    },
    headStyles: {
      fillColor: [BRAND.r, BRAND.g, BRAND.b],
      textColor: 255,
      fontStyle: "bold",
      fontSize: 8,
      cellPadding: { top: 3.5, bottom: 3.5, left: 3.5, right: 3.5 },
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 48, fontStyle: "bold" },
      1: { cellWidth: 40 },
      2: { cellWidth: 24 },
      3: { cellWidth: 36 },
      4: { cellWidth: 36 },
      5: { cellWidth: 36 },
      6: { cellWidth: "auto" },
    },
    didDrawPage: (data) => {
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(margin, pageH - 12, pageW - margin, pageH - 12);
      doc.setFontSize(7.5);
      doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
      doc.setFont("helvetica", "normal");
      doc.text("Greenbush  ·  Documento interno", margin, pageH - 6);
      doc.text(
        `Página ${data.pageNumber} de ${doc.getNumberOfPages()}`,
        pageW - margin,
        pageH - 6,
        {
          align: "right",
        },
      );
    },
  });

  const safePeriod = options.periodLabel
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9\-àáâãéêíóôõúç]/gi, "");
  doc.save(`calendario-projectos-${safePeriod || "export"}.pdf`);
}
