"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  SupplierForm,
  type SupplierFormData,
} from "../../_components/SupplierForm";

type SupplierDetail = {
  id: string;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  subcategories: string[];
  notes: string | null;
};

export default function EditarFornecedorPage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [initial, setInitial] = useState<Partial<SupplierFormData> | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<SupplierDetail>(`/api/suppliers/${id}`)
      .then((s) =>
        setInitial({
          name: s.name,
          contactName: s.contactName ?? "",
          email: s.email ?? "",
          phone: s.phone ?? "",
          subcategories: s.subcategories as SupplierFormData["subcategories"],
          notes: s.notes ?? "",
        }),
      )
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit(data: SupplierFormData) {
    setSubmitting(true);
    setError(null);
    try {
      await api.patch(`/api/suppliers/${id}`, {
        name: data.name,
        contactName: data.contactName || undefined,
        email: data.email || undefined,
        phone: data.phone || undefined,
        subcategories: data.subcategories,
        notes: data.notes || undefined,
      });
      router.push(`/admin/suppliers/${id}`);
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
          onClick={() => router.push("/admin/suppliers")}
          className="mt-4 text-sm text-primary hover:underline"
        >
          Voltar aos fornecedores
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
      <SupplierForm
        mode="edit"
        initialData={initial ?? {}}
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => router.push(`/admin/suppliers/${id}`)}
      />
    </>
  );
}
