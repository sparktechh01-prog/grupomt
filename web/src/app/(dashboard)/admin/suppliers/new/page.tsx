"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import {
  SupplierForm,
  type SupplierFormData,
} from "../_components/SupplierForm";

export default function NovoFornecedorPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(data: SupplierFormData) {
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.post<{ id: string }>("/api/suppliers", {
        name: data.name,
        contactName: data.contactName || undefined,
        email: data.email || undefined,
        phone: data.phone || undefined,
        subcategories: data.subcategories,
        notes: data.notes || undefined,
      });
      router.push(`/admin/suppliers/${created.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao criar fornecedor.");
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
      <SupplierForm
        mode="create"
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => router.push("/admin/suppliers")}
      />
    </>
  );
}
