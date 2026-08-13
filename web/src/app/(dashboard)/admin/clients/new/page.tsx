"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { listTags } from "@/lib/settings-api";
import type { Tag } from "@/lib/types";
import { ClientForm, type ClientFormData } from "../_components/ClientForm";

export default function NovoClientePage() {
  const router = useRouter();
  const [tags, setTags] = useState<Tag[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listTags()
      .then(setTags)
      .catch(() => {});
  }, []);

  async function handleSubmit(data: ClientFormData) {
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.post<{ id: string }>("/api/clients", {
        clientType: data.company.trim() ? "EMPRESA" : "PESSOA_SINGULAR",
        name: data.name,
        company: data.company || undefined,
        nuit: data.nuit || undefined,
        email: data.email,
        phone: data.phone || undefined,
        notes: data.notes || undefined,
      });
      // Add tags by name (API uses upsert by name)
      for (const tagId of data.tagIds) {
        const tag = tags.find((t) => t.id === tagId);
        if (tag)
          await api.post(`/api/clients/${created.id}/tags`, { name: tag.name });
      }
      router.push(`/admin/clients/${created.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao criar cliente.");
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
      <ClientForm
        mode="create"
        allTags={tags}
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => router.push("/admin/clients")}
      />
    </>
  );
}
