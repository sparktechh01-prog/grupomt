import { Injectable, OnModuleDestroy } from '@nestjs/common';
import type { Browser } from 'puppeteer';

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

const STATUS_LABELS: Record<string, string> = {
  TODO: 'Por Fazer',
  IN_PROGRESS: 'Em Curso',
  DONE: 'Concluída',
  CANCELLED: 'Cancelada',
};

interface TaskRow {
  title: string;
  assignee: { name: string } | null;
  dueDate: Date | string | null;
  status: string;
}

/** Renderiza a tabela de Tarefas de um Projecto/Pedido/Proposta numa página PDF. */
@Injectable()
export class TasksPdfService implements OnModuleDestroy {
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

  async renderTasksPdf(title: string, tasks: TaskRow[]): Promise<Buffer> {
    const rows = tasks
      .map(
        (t) => `
      <tr>
        <td>${escapeHtml(t.title)}</td>
        <td>${escapeHtml(t.assignee?.name ?? '—')}</td>
        <td>${fmtDate(t.dueDate)}</td>
        <td>${escapeHtml(STATUS_LABELS[t.status] ?? t.status)}</td>
      </tr>`,
      )
      .join('');

    const html = `<!doctype html>
<html lang="pt">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; margin: 0; font-size: 12px; }
  .header { border-bottom: 3px solid #20943C; padding-bottom: 12px; margin-bottom: 18px; }
  .brand { font-size: 18px; font-weight: 700; color: #20943C; }
  h1 { font-size: 16px; margin: 6px 0 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  th { text-align: left; font-size: 10px; text-transform: uppercase; color: #64748b; border-bottom: 1px solid #e2e8f0; padding: 6px 4px; }
  td { padding: 7px 4px; border-bottom: 1px solid #f1f5f9; font-size: 11.5px; }
</style>
</head>
<body>
  <div class="header">
    <div class="brand">GREENBUSH</div>
    <h1>${escapeHtml(title)}</h1>
  </div>
  <table>
    <thead><tr><th>Tarefa</th><th>Responsável</th><th>Prazo</th><th>Estado</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;

    const browser = await this.getBrowser();
    const page = await browser.newPage();
    try {
      await page.setContent(html, { waitUntil: 'load' });
      const pdf = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '16mm', bottom: '14mm', left: '14mm', right: '14mm' },
      });
      return Buffer.from(pdf);
    } finally {
      await page.close();
    }
  }
}
