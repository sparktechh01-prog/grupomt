"use client";

import { ArrowLeft, Pencil, Users } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { TeamListItem } from "@/lib/types";

const fmtMZN = (v: number) =>
  new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    maximumFractionDigits: 0,
  }).format(v);

export default function TeamDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [team, setTeam] = useState<TeamListItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<TeamListItem>(`/api/staff/teams/${id}`)
      .then(setTeam)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading)
    return (
      <div className="py-32 text-center text-sm text-slate-400">
        A carregar…
      </div>
    );
  if (error || !team) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-slate-400">
        <p className="text-sm">{error ?? "Equipa não encontrada."}</p>
        <button
          type="button"
          onClick={() => router.push("/admin/teams")}
          className="mt-4 text-sm text-primary hover:underline"
        >
          Voltar às equipas
        </button>
      </div>
    );
  }

  const totalCost = team.members.reduce(
    (sum, m) => sum + Number(m.staff.dailyCostMzn),
    0,
  );
  const employees = team.members.filter(
    (m) => m.staff.employmentType === "EMPLOYEE",
  ).length;
  const freelancers = team.members.filter(
    (m) => m.staff.employmentType === "FREELANCER",
  ).length;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-4">
        <button
          type="button"
          onClick={() => router.push("/admin/teams")}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar às equipas
        </button>
        <button
          type="button"
          onClick={() => router.push(`/admin/teams/${id}/edit`)}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <Pencil className="h-3.5 w-3.5" /> Editar
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
          <Users className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{team.name}</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Criada em{" "}
            {new Date(team.createdAt).toLocaleDateString("pt-MZ", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total de membros", value: team.members.length },
          { label: "Efectivos", value: employees },
          { label: "Freelancers", value: freelancers },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4"
          >
            <p className="text-xs text-slate-400 uppercase tracking-wide">
              {k.label}
            </p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">
              {k.value}
            </p>
          </div>
        ))}
      </div>

      {/* Membros */}
      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-6 py-4">
          <Users className="h-4 w-4 text-slate-400" />
          <h2 className="text-sm font-semibold text-slate-900">
            Membros da equipa
          </h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                Colaborador
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                Função
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                Vínculo
              </th>
              <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                Custo/dia
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {team.members.map(({ id: memberId, staffId, staff }) => (
              <tr
                key={memberId}
                onClick={() => router.push(`/admin/staff/${staffId}`)}
                className="hover:bg-slate-50/60 cursor-pointer transition-colors"
              >
                <td className="px-6 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {staff.fullName
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")}
                    </div>
                    <span className="font-medium text-slate-800">
                      {staff.fullName}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-3.5 text-slate-500 text-xs">
                  {staff.role}
                </td>
                <td className="px-6 py-3.5">
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                      staff.employmentType === "EMPLOYEE"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {staff.employmentType === "EMPLOYEE"
                      ? "Efectivo"
                      : "Freelancer"}
                  </span>
                </td>
                <td className="px-6 py-3.5 text-right font-medium text-slate-800 tabular-nums">
                  {fmtMZN(Number(staff.dailyCostMzn))}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-200 bg-slate-50/60">
              <td
                colSpan={3}
                className="px-6 py-3 text-xs font-semibold text-slate-500"
              >
                Custo diário total da equipa
              </td>
              <td className="px-6 py-3 text-right text-sm font-semibold text-slate-900 tabular-nums">
                {fmtMZN(totalCost)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
