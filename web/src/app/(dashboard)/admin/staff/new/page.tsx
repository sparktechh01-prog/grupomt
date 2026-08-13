"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { StaffForm, type StaffFormData } from "../_components/StaffForm";

export default function NovoStaffPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(data: StaffFormData) {
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.post<{ id: string }>("/api/staff", {
        fullName: data.fullName,
        role: data.role,
        employmentType: data.employmentType,
        dailyCostMzn: Number(data.dailyCostMzn),
        active: data.active,
        availability: data.availability || undefined,
      });
      router.push(`/admin/staff/${created.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao criar colaborador.");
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
      <StaffForm
        mode="create"
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => router.push("/admin/staff")}
      />
    </>
  );
}
