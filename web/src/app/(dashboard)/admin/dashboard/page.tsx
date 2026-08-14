"use client";

import { authClient } from "@/lib/auth-client";

/**
 * Dashboard provisório.
 *
 * O dashboard anterior consumia `analytics-api` e `projects-api`, removidos com
 * o domínio Greenbush (API-IMPLEMENTATION-PLAN.md §2.1). Os painéis definitivos
 * — grupo, empresa e projecto (Mapa Funcional §04) — são construídos nas fases
 * A1 (consolidação do grupo), A2 (projecto) e A7 (comparativo entre empresas).
 */
export default function DashboardPage() {
  const { data: session } = authClient.useSession();

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold text-slate-900">
        Bem-vindo{session?.user?.name ? `, ${session.user.name}` : ""}
      </h1>
      <p className="mt-2 text-slate-600">
        Sistema Integrado de Gestão do Grupo M&amp;T
      </p>

      <div className="mt-8 rounded-lg border border-slate-200 bg-slate-50 p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Estado da plataforma
        </h2>
        <p className="mt-3 text-slate-700">
          A fundação multi-empresa está em construção. Os módulos de obra —
          projectos, orçamento, autos de medição, BAMs, requisições, stock,
          pessoal, frota e concursos — entram nas fases seguintes.
        </p>
        <p className="mt-3 text-sm text-slate-500">
          Disponível nesta fase: gestão de utilizadores e notificações.
        </p>
      </div>
    </div>
  );
}
