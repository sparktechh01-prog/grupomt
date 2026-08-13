import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import type { ProposalDetail } from "./types";

function fmtMzn(val: number | null | undefined) {
  if (val === null || val === undefined) return "—";
  return new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    minimumFractionDigits: 2,
  }).format(val);
}

function fmtDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("pt-MZ", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function exportProposalToPdf(proposal: ProposalDetail) {
  const doc = new jsPDF();
  const lines = proposal.financial?.lines ?? [];

  doc.setFontSize(16);
  doc.text(`Proposta ${proposal.code} — v${proposal.version}`, 14, 18);
  doc.setFontSize(11);
  doc.text(proposal.title, 14, 26);

  doc.setFontSize(9);
  doc.text(`Cliente: ${proposal.client.name}`, 14, 34);
  doc.text(
    `Categoria: ${proposal.category === "EVENTO" ? "Evento" : "Branding"}`,
    14,
    39,
  );
  doc.text(`Válida até: ${fmtDate(proposal.validUntil)}`, 14, 44);

  let y = 54;
  if (proposal.technical?.scopeDescription) {
    doc.setFontSize(11);
    doc.text("Âmbito", 14, y);
    y += 6;
    doc.setFontSize(9);
    const wrapped = doc.splitTextToSize(
      proposal.technical.scopeDescription,
      180,
    );
    doc.text(wrapped, 14, y);
    y += wrapped.length * 4.5 + 6;
  }

  autoTable(doc, {
    startY: y,
    head: [["Descrição", "Qtd", "Unid.", "Preço unit.", "Total"]],
    body: lines.map((l) => [
      l.description,
      String(l.quantity),
      l.unit,
      fmtMzn(l.unitPriceMzn),
      fmtMzn(l.quantity * l.unitPriceMzn),
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [32, 148, 60] },
  });

  const finalY =
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
      .finalY + 10;
  doc.setFontSize(10);
  doc.text(`Subtotal: ${fmtMzn(proposal.financial?.subtotalMzn)}`, 140, finalY);
  doc.text(`Total: ${fmtMzn(proposal.financial?.totalMzn)}`, 140, finalY + 6);

  doc.save(`${proposal.code}.pdf`);
}

export function exportProposalToExcel(proposal: ProposalDetail) {
  const lines = proposal.financial?.lines ?? [];

  const infoSheet = XLSX.utils.aoa_to_sheet([
    ["Código", proposal.code],
    ["Versão", proposal.version],
    ["Título", proposal.title],
    ["Cliente", proposal.client.name],
    ["Categoria", proposal.category],
    ["Estado", proposal.status],
    ["Válida até", fmtDate(proposal.validUntil)],
    [],
    ["Subtotal (MZN)", proposal.financial?.subtotalMzn ?? 0],
    ["Total (MZN)", proposal.financial?.totalMzn ?? 0],
    ["Margem (%)", proposal.financial?.marginPct ?? ""],
  ]);

  const linesSheet = XLSX.utils.json_to_sheet(
    lines.map((l) => ({
      Descrição: l.description,
      Quantidade: l.quantity,
      Unidade: l.unit,
      "Custo unit. (MZN)": l.unitCostMzn,
      "Preço unit. (MZN)": l.unitPriceMzn,
      "Total (MZN)": l.quantity * l.unitPriceMzn,
    })),
  );

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, infoSheet, "Resumo");
  XLSX.utils.book_append_sheet(workbook, linesSheet, "Linhas");

  XLSX.writeFile(workbook, `${proposal.code}.xlsx`);
}
