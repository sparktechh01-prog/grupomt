"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { listStaff } from "@/lib/staff-api";
import type { StaffListItem } from "@/lib/types";
import { TeamForm, type TeamFormData } from "../_components/TeamForm";

export default function NovaEquipaPage() {
  const router = useRouter();
  const [allStaff, setAllStaff] = useState<StaffListItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listStaff({ limit: 100 })
      .then((r) => setAllStaff(r.data))
      .catch(() => {});
  }, []);

  async function handleSubmit(data: TeamFormData) {
    setSubmitting(true);
    setError(null);
    try {
      const team = await api.post<{ id: string }>("/api/staff/teams", {
        name: data.name,
      });
      await Promise.all(
        data.memberIds.map((staffId) =>
          api.post(`/api/staff/teams/${team.id}/members`, { staffId }),
        ),
      );
      router.push(`/admin/teams/${team.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao criar equipa.");
      setSubmitting(false);
    }
  }

  return (
    <>
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <TeamForm
        mode="create"
        allStaff={allStaff}
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => router.push("/admin/teams")}
      />
    </>
  );
}
