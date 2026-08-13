"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { listStaff } from "@/lib/staff-api";
import type { StaffListItem, TeamListItem } from "@/lib/types";
import { TeamForm, type TeamFormData } from "../../_components/TeamForm";

export default function EditarEquipaPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [initial, setInitial] = useState<Partial<TeamFormData> | null>(null);
  const [origMembers, setOrigMembers] = useState<string[]>([]);
  const [allStaff, setAllStaff] = useState<StaffListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<TeamListItem>(`/api/staff/teams/${id}`),
      listStaff({ limit: 100 }),
    ])
      .then(([team, staffRes]) => {
        const memberIds = team.members.map((m) => m.staffId);
        setOrigMembers(memberIds);
        setInitial({ name: team.name, memberIds });
        setAllStaff(staffRes.data);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit(data: TeamFormData) {
    setSubmitting(true);
    setError(null);
    try {
      await api.patch(`/api/staff/teams/${id}`, { name: data.name });

      const toAdd = data.memberIds.filter((sid) => !origMembers.includes(sid));
      const toRemove = origMembers.filter(
        (sid) => !data.memberIds.includes(sid),
      );
      await Promise.all([
        ...toAdd.map((staffId) =>
          api.post(`/api/staff/teams/${id}/members`, { staffId }),
        ),
        ...toRemove.map((staffId) =>
          api.delete(`/api/staff/teams/${id}/members/${staffId}`),
        ),
      ]);
      router.push(`/admin/teams/${id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao guardar alterações.");
      setSubmitting(false);
    }
  }

  if (loading)
    return (
      <div className="py-32 text-center text-sm text-slate-400">
        A carregar…
      </div>
    );
  if (error && !initial) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-slate-400">
        <p className="text-sm">{error}</p>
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

  return (
    <>
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <TeamForm
        mode="edit"
        initialData={initial ?? {}}
        allStaff={allStaff}
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => router.push(`/admin/teams/${id}`)}
      />
    </>
  );
}
