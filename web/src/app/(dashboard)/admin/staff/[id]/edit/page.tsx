"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { StaffForm, type StaffFormData } from "../../_components/StaffForm";

type StaffDetail = {
  id: string;
  fullName: string;
  role: string;
  employmentType: "EMPLOYEE" | "FREELANCER";
  dailyCostMzn: number;
  active: boolean;
  availability: string | null;
};

export default function EditarStaffPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [initial, setInitial] = useState<Partial<StaffFormData> | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<StaffDetail>(`/api/staff/${id}`)
      .then((s) =>
        setInitial({
          fullName: s.fullName,
          role: s.role,
          employmentType: s.employmentType,
          dailyCostMzn: String(s.dailyCostMzn),
          active: s.active,
          availability: s.availability ?? "",
        }),
      )
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit(data: StaffFormData) {
    setSubmitting(true);
    setError(null);
    try {
      await api.patch(`/api/staff/${id}`, {
        fullName: data.fullName,
        role: data.role,
        employmentType: data.employmentType,
        dailyCostMzn: Number(data.dailyCostMzn),
        active: data.active,
        availability: data.availability || undefined,
      });
      router.push(`/admin/staff/${id}`);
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
          onClick={() => router.push("/admin/staff")}
          className="mt-4 text-sm text-primary hover:underline"
        >
          Voltar ao staff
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
      <StaffForm
        mode="edit"
        initialData={initial ?? {}}
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => router.push(`/admin/staff/${id}`)}
      />
    </>
  );
}
