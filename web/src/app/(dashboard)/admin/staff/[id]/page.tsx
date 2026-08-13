"use client";

import { ArrowLeft, Briefcase, Mail, Pencil, User } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { StaffEmploymentType } from "@/lib/types";

// ── Tipos ─────────────────────────────────────────────────────────────────

type Allocation = {
  id: string;
  roleOnProject: string | null;
  allocatedDays: number;
  costMzn: number;
  project: { id: string; code: string; name: string };
};

type StaffDetail = {
  id: string;
  fullName: string;
  role: string;
  employmentType: StaffEmploymentType;
  dailyCostMzn: number;
  active: boolean;
  availability: string | null;
  user: { id: string; name: string; email: string } | null;
  teamMemberships: { team: { id: string; name: string } }[];
  allocations: Allocation[];
};

// ── Helpers ───────────────────────────────────────────────────────────────

const fmtMZN = (v: number) =>
  new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    maximumFractionDigits: 0,
  }).format(v);

const EMPLOYMENT_LABEL: Record<StaffEmploymentType, string> = {
  EMPLOYEE: "Funcionário",
  FREELANCER: "Freelancer",
};

const EMPLOYMENT_CLASS: Record<StaffEmploymentType, string> = {
  EMPLOYEE: "bg-blue-50 text-blue-700",
  FREELANCER: "bg-amber-50 text-amber-700",
};

// ── Página ────────────────────────────────────────────────────────────────

export default function StaffDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [member, setMember] = useState<StaffDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<StaffDetail>(`/api/staff/${id}`)
      .then(setMember)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading)
    return (
      <div className="py-32 text-center text-sm text-slate-400">
        A carregar…
      </div>
    );
  if (error || !member) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-slate-400">
        <p className="text-sm">{error ?? "Colaborador não encontrado."}</p>
        <button
          type="button"
          onClick={() => router.push("/admin/staff")}
          className="mt-4 text-sm text-primary hover:underline"
        >
          Voltar ao staff
        </button>
      </div>
    );
  }

  const totalDias = member.allocations.reduce((s, a) => s + a.allocatedDays, 0);
  const totalCusto = member.allocations.reduce(
    (s, a) => s + Number(a.costMzn),
    0,
  );

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-4">
        <button
          type="button"
          onClick={() => router.push("/admin/staff")}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar ao staff
        </button>
        <button
          type="button"
          onClick={() => router.push(`/admin/staff/${id}/edit`)}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <Pencil className="h-3.5 w-3.5" /> Editar
        </button>
      </div>

      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold text-slate-900">
            {member.fullName}
          </h1>
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${EMPLOYMENT_CLASS[member.employmentType]}`}
          >
            {EMPLOYMENT_LABEL[member.employmentType]}
          </span>
          {!member.active && (
            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-400">
              Inactivo
            </span>
          )}
        </div>
        <p className="text-sm text-slate-400 mt-0.5">{member.role}</p>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* ── Coluna principal (2/3) ── */}
        <div className="col-span-2 space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Projectos", value: String(member.allocations.length) },
              { label: "Dias alocados", value: String(totalDias) },
              { label: "Custo total", value: fmtMZN(totalCusto) },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4"
              >
                <p className="text-xs text-slate-400 uppercase tracking-wide">
                  {kpi.label}
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-900">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          {/* Alocações */}
          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-slate-100 px-6 py-4">
              <Briefcase className="h-4 w-4 text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-900">
                Histórico de projectos
              </h2>
              <span className="ml-auto text-xs text-slate-400">
                {member.allocations.length} alocações
              </span>
            </div>
            {member.allocations.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-slate-400">
                Nenhuma alocação registada.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Projecto
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Função
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Dias
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Custo
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {member.allocations.map((a) => (
                    <tr
                      key={a.id}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <p className="font-medium text-slate-800">
                          {a.project.name}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5 font-mono">
                          {a.project.code}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {a.roleOnProject ?? (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right font-medium text-slate-700 tabular-nums">
                        {a.allocatedDays}d
                      </td>
                      <td className="px-6 py-4 text-right font-medium text-slate-800 tabular-nums">
                        {fmtMZN(Number(a.costMzn))}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-slate-100 bg-slate-50/50">
                  <tr>
                    <td
                      colSpan={2}
                      className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide"
                    >
                      Total
                    </td>
                    <td className="px-6 py-3 text-right font-semibold text-slate-800 tabular-nums">
                      {totalDias}d
                    </td>
                    <td className="px-6 py-3 text-right font-semibold text-slate-800 tabular-nums">
                      {fmtMZN(totalCusto)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )}
          </div>
        </div>

        {/* ── Sidebar (1/3) ── */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-4">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-900">Dados</h2>
            </div>
            <div className="space-y-3">
              {member.user?.email && (
                <div className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" />
                  <div>
                    <p className="text-xs text-slate-400">Email</p>
                    <a
                      href={`mailto:${member.user.email}`}
                      className="text-sm text-primary hover:underline break-all"
                    >
                      {member.user.email}
                    </a>
                  </div>
                </div>
              )}
              {member.availability && (
                <div>
                  <p className="text-xs text-slate-400">Disponibilidade</p>
                  <p className="text-sm text-slate-600 mt-0.5">
                    {member.availability}
                  </p>
                </div>
              )}
              {member.teamMemberships.length > 0 && (
                <div>
                  <p className="text-xs text-slate-400 mb-1">Equipas</p>
                  <div className="flex flex-wrap gap-1">
                    {member.teamMemberships.map((tm) => (
                      <span
                        key={tm.team.id}
                        className="inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                      >
                        {tm.team.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Resumo financeiro
            </h2>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Custo por dia</span>
                <span className="font-medium text-slate-800">
                  {fmtMZN(Number(member.dailyCostMzn))}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Dias alocados</span>
                <span className="font-medium text-slate-800">{totalDias}d</span>
              </div>
              <div className="h-px bg-slate-100" />
              <div className="flex justify-between text-sm">
                <span className="font-medium text-slate-700">Custo total</span>
                <span className="font-semibold text-slate-900">
                  {fmtMZN(totalCusto)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
