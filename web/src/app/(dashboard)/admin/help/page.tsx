"use client";

import { BookOpen, ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";

// ── FAQ ────────────────────────────────────────────────────────────────────────

const FAQS = [
  {
    q: "Como criar um novo pedido?",
    a: 'Aceda a Pedidos no menu lateral e clique em "Novo pedido". Preencha os dados do cliente, tipo de evento, data e origem do pedido. O pedido fica em estado "Novo" até ser qualificado.',
  },
  {
    q: "Como converter um pedido numa proposta?",
    a: 'Abra o detalhe do pedido e clique em "Criar proposta". A proposta é criada automaticamente com os dados do pedido. Pode depois editar as secções técnica e financeira antes de enviar ao cliente.',
  },
  {
    q: "Como aceitar uma proposta e criar um projecto?",
    a: 'Na página da proposta, depois de enviada ao cliente, clique em "Aceitar e converter em projecto". O projecto é criado automaticamente e a proposta fica no estado "Aceite".',
  },
  {
    q: "Como gerir os níveis de acesso dos utilizadores?",
    a: "Aceda a Configurações → Níveis de Acesso. Verá uma tabela com todos os utilizadores e as secções da plataforma. Clique em cada célula para activar ou desactivar o acesso. As alterações guardam automaticamente.",
  },
  {
    q: "Como adicionar equipamento ao catálogo?",
    a: 'Aceda a Equipamentos & Materiais e clique em "Novo item". Pode definir se o equipamento é próprio (interno) ou alugado (externo), custo base e preço de venda. Os itens do catálogo podem depois ser adicionados às linhas de proposta.',
  },
  {
    q: "Como registar um pagamento recebido de um projecto?",
    a: 'Abra o detalhe do projecto e vá ao separador "Financeiro". Clique em "Registar pagamento", introduza o valor e a data. O pagamento fica registado e os KPIs financeiros são actualizados.',
  },
  {
    q: "Como funciona o calendário de eventos?",
    a: "O calendário mostra todos os projectos com datas de evento definidas. Os conflitos de datas são assinalados visualmente. Pode clicar num evento para aceder directamente ao projecto.",
  },
  {
    q: "Como exportar uma proposta?",
    a: 'Na página da proposta, use os botões "Exportar PDF" ou "Exportar Excel" no topo da página. O PDF inclui todas as secções e o Excel inclui as linhas financeiras e totais.',
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-slate-100 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-slate-800 hover:bg-slate-50/60 transition-colors"
      >
        {q}
        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
        )}
      </button>
      {open && (
        <div className="px-5 pb-4 text-sm text-slate-500 leading-relaxed">
          {a}
        </div>
      )}
    </div>
  );
}

// ── Página ─────────────────────────────────────────────────────────────────────

export default function HelpPage() {
  return (
    <div className="space-y-8 pb-16">
      {/* Introdução */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 flex items-start gap-4">
        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
          <BookOpen className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Bem-vindo à Central de Ajuda
          </h2>
          <p className="text-sm text-slate-500 mt-1 leading-relaxed">
            Aqui encontra informação sobre as principais funcionalidades da
            plataforma Greenbush. Utilize a secção de perguntas frequentes para
            resolver dúvidas comuns ou navegue directamente para a área
            pretendida.
          </p>
        </div>
      </div>

      {/* FAQ */}
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400 mb-3">
          Perguntas frequentes
        </h2>
        <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
          {FAQS.map((item) => (
            <FaqItem key={item.q} q={item.q} a={item.a} />
          ))}
        </div>
      </div>
    </div>
  );
}
