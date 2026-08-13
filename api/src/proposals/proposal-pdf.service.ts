import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import type { Browser } from 'puppeteer';

const BRAND_GREEN = '#20943C';

let logoDataUri: string | null = null;
function getLogoDataUri(): string {
  if (logoDataUri) return logoDataUri;
  try {
    const buf = readFileSync(
      join(__dirname, '..', 'common', 'assets', 'greenbush-logo.png'),
    );
    logoDataUri = `data:image/png;base64,${buf.toString('base64')}`;
  } catch {
    logoDataUri = '';
  }
  return logoDataUri;
}

function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function fmtDate(value: Date | string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('pt-MZ', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function fmtMzn(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  return (
    new Intl.NumberFormat('pt-MZ', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(n) + ' MZN'
  );
}

/** Renderiza a Proposta numa página HTML/CSS e converte para PDF via Chromium headless. */
@Injectable()
export class ProposalPdfService implements OnModuleDestroy {
  private browserPromise: Promise<Browser> | null = null;

  private async getBrowser(): Promise<Browser> {
    if (!this.browserPromise) {
      const puppeteer = await import('puppeteer');
      this.browserPromise = puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
    }
    return this.browserPromise;
  }

  async onModuleDestroy() {
    if (this.browserPromise) {
      const browser = await this.browserPromise;
      await browser.close();
    }
  }

  async renderProposalPdf(proposal: any): Promise<Buffer> {
    const html = this.buildHtml(proposal);
    const browser = await this.getBrowser();
    const page = await browser.newPage();
    try {
      await page.setContent(html, { waitUntil: 'load' });
      // Margens geridas inteiramente via CSS (padding do body + rodapé fixo),
      // para o rodapé/assinaturas ficarem sempre colados ao fundo da folha
      // independentemente da quantidade de conteúdo.
      const pdf = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' },
      });
      return Buffer.from(pdf);
    } finally {
      await page.close();
    }
  }

  private buildHtml(proposal: any): string {
    const client = proposal.client ?? {};
    const clientName =
      client.clientType === 'EMPRESA'
        ? client.company || client.name
        : client.name;
    const technical = proposal.technical;
    const financial = proposal.financial;
    const lines = financial?.lines ?? [];
    const technicalItems = (technical?.items ?? []).filter(
      (i: { item?: { label: string }; checked: boolean }) => i.checked,
    );

    const linesRows = lines
      .map(
        (l: {
          description: string;
          quantity: number;
          unit: string;
          unitPriceMzn: number;
          lineTotalMzn: number;
        }) => `
      <tr>
        <td>${escapeHtml(l.description)}</td>
        <td class="num">${escapeHtml(l.quantity)} ${escapeHtml(l.unit)}</td>
        <td class="num">${fmtMzn(l.unitPriceMzn)}</td>
        <td class="num">${fmtMzn(l.lineTotalMzn)}</td>
      </tr>`,
      )
      .join('');

    const technicalChecklist = technicalItems.length
      ? `<ul class="checklist">${technicalItems
          .map(
            (i: { item?: { label: string } }) =>
              `<li>${escapeHtml(i.item?.label ?? '')}</li>`,
          )
          .join('')}</ul>`
      : '<p class="muted">Sem requisitos técnicos seleccionados.</p>';

    const logo = getLogoDataUri();

    return `<!doctype html>
<html lang="pt">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: 'Segoe UI', Arial, sans-serif;
    color: #1e293b;
    font-size: 12px;
    /* Espaço reservado em baixo para o rodapé fixo não sobrepor o conteúdo. */
    padding: 14mm 16mm 46mm;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 3px solid ${BRAND_GREEN};
    padding-bottom: 14px;
    margin-bottom: 20px;
  }
  .brand img { height: 30px; width: auto; display: block; }
  .doc-meta { text-align: right; font-size: 11px; color: #64748b; }
  .doc-meta .code { font-family: monospace; font-size: 13px; color: #1e293b; font-weight: 600; }
  h1 { font-size: 18px; margin: 0 0 4px; color: #0f172a; }
  .subtitle { color: #64748b; margin: 0 0 18px; font-size: 12px; }
  .grid { display: flex; gap: 24px; margin-bottom: 20px; }
  .col { flex: 1; }
  .section-title {
    font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px;
    color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 8px;
  }
  .kv { display: flex; justify-content: space-between; padding: 3px 0; font-size: 11.5px; }
  .kv .k { color: #64748b; }
  .kv .v { color: #0f172a; font-weight: 500; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th { text-align: left; font-size: 10px; text-transform: uppercase; color: #64748b; border-bottom: 1px solid #e2e8f0; padding: 6px 4px; }
  td { padding: 7px 4px; border-bottom: 1px solid #f1f5f9; font-size: 11.5px; }
  td.num, th.num { text-align: right; }
  .checklist { margin: 0; padding-left: 16px; }
  .checklist li { font-size: 11.5px; padding: 2px 0; }
  .muted { color: #94a3b8; font-style: italic; font-size: 11.5px; }
  .totals { margin-top: 10px; margin-left: auto; width: 260px; }
  .totals .row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 12px; }
  .totals .row.total { border-top: 2px solid ${BRAND_GREEN}; font-weight: 700; font-size: 14px; padding-top: 8px; color: ${BRAND_GREEN}; }
  .no-vat {
    display: inline-block; margin-top: 6px; font-size: 10px; color: #b45309;
    background: #fffbeb; border: 1px solid #fde68a; border-radius: 4px; padding: 3px 8px;
  }
  .rich-text p { margin: 0.25rem 0; font-size: 11.5px; }
  .rich-text ul { list-style-type: disc; padding-left: 1.1rem; margin: 0.25rem 0; }
  .rich-text ol { list-style-type: decimal; padding-left: 1.1rem; margin: 0.25rem 0; }
  .rich-text li { margin: 0.1rem 0; font-size: 11.5px; }
  .rich-text strong { font-weight: 600; }
  .rich-text em { font-style: italic; }

  /* Rodapé fixo — assinaturas + aviso legal, sempre colados ao fundo da folha,
     independentemente da extensão do conteúdo acima (elementos "fixed" no
     modo de impressão do Chromium repetem-se na mesma posição em cada página). */
  .page-footer {
    position: fixed;
    bottom: 10mm;
    left: 16mm;
    right: 16mm;
  }
  .signatures { display: flex; gap: 16px; margin-bottom: 10px; }
  .signature { flex: 1; text-align: center; }
  .signature .line { border-top: 1px solid #94a3b8; margin-bottom: 4px; padding-top: 4px; }
  .signature .role { font-size: 10px; color: #64748b; }
  .legal { border-top: 1px solid #e2e8f0; padding-top: 8px; font-size: 9.5px; color: #94a3b8; text-align: center; }
</style>
</head>
<body>
  <div class="header">
    <div class="brand">${logo ? `<img src="${logo}" alt="Greenbush" />` : 'GREENBUSH'}</div>
    <div class="doc-meta">
      <div class="code">${escapeHtml(proposal.code)}${proposal.version > 1 ? ` · v${proposal.version}` : ''}</div>
      <div>Emitida em ${fmtDate(new Date())}</div>
      ${proposal.validUntil ? `<div>Válida até ${fmtDate(proposal.validUntil)}</div>` : ''}
    </div>
  </div>

  <h1>${escapeHtml(proposal.title)}</h1>
  <p class="subtitle">Proposta comercial — ${escapeHtml(proposal.category)}</p>

  <div class="grid">
    <div class="col">
      <div class="section-title">Cliente</div>
      <div class="kv"><span class="k">Nome</span><span class="v">${escapeHtml(clientName)}</span></div>
      ${client.nuit ? `<div class="kv"><span class="k">NUIT</span><span class="v">${escapeHtml(client.nuit)}</span></div>` : ''}
      ${client.email ? `<div class="kv"><span class="k">Email</span><span class="v">${escapeHtml(client.email)}</span></div>` : ''}
    </div>
    <div class="col">
      <div class="section-title">Evento</div>
      ${proposal.eventDate ? `<div class="kv"><span class="k">Data</span><span class="v">${fmtDate(proposal.eventDate)}</span></div>` : ''}
      ${proposal.setupDate ? `<div class="kv"><span class="k">Montagem</span><span class="v">${fmtDate(proposal.setupDate)}</span></div>` : ''}
      ${proposal.teardownDate ? `<div class="kv"><span class="k">Desmontagem</span><span class="v">${fmtDate(proposal.teardownDate)}</span></div>` : ''}
    </div>
  </div>

  <div class="section-title">Requisitos técnicos</div>
  ${technicalChecklist}
  ${technical?.scopeDescription ? `<div class="rich-text" style="margin-top:8px;">${technical.scopeDescription}</div>` : ''}

  <div class="section-title" style="margin-top:18px;">Artigos e serviços</div>
  <table>
    <thead>
      <tr><th>Descrição</th><th class="num">Qtd.</th><th class="num">Preço unit.</th><th class="num">Total</th></tr>
    </thead>
    <tbody>${linesRows}</tbody>
  </table>

  <div class="totals">
    <div class="row"><span>Subtotal</span><span>${fmtMzn(financial?.subtotalMzn)}</span></div>
    ${financial?.discountMzn ? `<div class="row"><span>Desconto</span><span>-${fmtMzn(financial.discountMzn)}</span></div>` : ''}
    <div class="row total"><span>Total</span><span>${fmtMzn(financial?.totalMzn)}</span></div>
  </div>
  <div style="text-align:right;"><span class="no-vat">Valores apresentados sem IVA</span></div>

  <div class="page-footer">
    <div class="signatures">
      <div class="signature"><div class="line"></div><div class="role">Gestor Operacional</div></div>
      <div class="signature"><div class="line"></div><div class="role">Gestor Financeiro</div></div>
      <div class="signature"><div class="line"></div><div class="role">Director</div></div>
    </div>
    <div class="legal">Greenbush — Proposta gerada automaticamente. Sujeita aos termos e condições gerais de prestação de serviços.</div>
  </div>
</body>
</html>`;
  }
}
