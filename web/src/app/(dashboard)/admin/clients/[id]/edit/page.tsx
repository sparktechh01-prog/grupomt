"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { listTags } from "@/lib/settings-api";
import type { Tag } from "@/lib/types";
import { ClientForm, type ClientFormData } from "../../_components/ClientForm";

type ClientDetail = {
  id: string;
  name: string;
  company: string | null;
  nuit: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  tags: Array<{ id: string; tagId: string; tag: { id: string; name: string } }>;
};

export default function EditarClientePage() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  const [initial, setInitial] = useState<Partial<ClientFormData> | null>(null);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.get<ClientDetail>(`/api/clients/${id}`), listTags()])
      .then(([client, allTags]) => {
        setTags(allTags);
        setInitial({
          name: client.name,
          company: client.company ?? "",
          nuit: client.nuit ?? "",
          email: client.email ?? "",
          phone: client.phone ?? "",
          notes: client.notes ?? "",
          tagIds: client.tags.map((t) => t.tag.id),
        });
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit(data: ClientFormData) {
    setSubmitting(true);
    setError(null);
    try {
      await api.patch(`/api/clients/${id}`, {
        name: data.name,
        company: data.company || undefined,
        nuit: data.nuit || undefined,
        email: data.email,
        phone: data.phone || undefined,
        notes: data.notes || undefined,
      });
      // Sync tags: fetch current state, diff, add by name, remove by tagId
      const current = await api.get<ClientDetail>(`/api/clients/${id}`);
      const currentTagIds = current.tags.map((t) => t.tag.id);
      const toAdd = data.tagIds.filter((tid) => !currentTagIds.includes(tid));
      const toRemove = current.tags.filter(
        (t) => !data.tagIds.includes(t.tag.id),
      );
      await Promise.all([
        ...toAdd.map((tagId) => {
          const tag = tags.find((t) => t.id === tagId);
          return tag
            ? api.post(`/api/clients/${id}/tags`, { name: tag.name })
            : Promise.resolve();
        }),
        ...toRemove.map((t) =>
          api.delete(`/api/clients/${id}/tags/${t.tag.id}`),
        ),
      ]);
      router.push(`/admin/clients/${id}`);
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
          onClick={() => router.push("/admin/clients")}
          className="mt-4 text-sm text-primary hover:underline"
        >
          Voltar aos clientes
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
      <ClientForm
        mode="edit"
        initialData={initial ?? {}}
        allTags={tags}
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => router.push(`/admin/clients/${id}`)}
      />
    </>
  );
}
