"use client";

import { Eye, Pencil, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertModal } from "@/components/ui/alert-modal";
import { rejectProposal } from "@/lib/proposals-api";
import { listSettingItems, type SettingListItem } from "@/lib/settings-api";
import type { ProposalStatus } from "@/lib/types";

function RejectModal({
  open,
  onConfirm,
  onCancel,
  loading,
}: {
  open: boolean;
  onConfirm: (rejectionReasonItemId: string) => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const [reasonItemId, setReasonItemId] = useState("");
  const [reasons, setReasons] = useState<SettingListItem[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) {
      setReasonItemId("");
      listSettingItems("REJECTION_REASON")
        .then(setReasons)
        .catch(() => setReasons([]));
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onCancel]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      aria-modal="true"
      role="dialog"
    >
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onCancel}
      />
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-xl ring-1 ring-slate-200/80 animate-in fade-in zoom-in-95 duration-150">
        <button
          type="button"
          onClick={onCancel}
          className="absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          aria-label="Fechar"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Reverter proposta
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Seleccione o motivo da recusa/reversão.
          </p>
          <div className="mt-3 space-y-2">
            {reasons.length > 0 ? (
              reasons.map((r) => (
                <label
                  key={r.id}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm cursor-pointer transition-colors ${
                    reasonItemId === r.id
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-slate-200 text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="rejectionReason"
                    checked={reasonItemId === r.id}
                    onChange={() => setReasonItemId(r.id)}
                    className="accent-primary"
                  />
                  {r.label}
                </label>
              ))
            ) : (
              <p className="text-xs text-slate-400">
                Nenhum motivo configurado. Adicione motivos em Definições →
                Pipeline.
              </p>
            )}
          </div>
          <div className="mt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => reasonItemId && onConfirm(reasonItemId)}
              disabled={loading || !reasonItemId}
              className="rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 transition-colors"
            >
              {loading ? "A processar…" : "Reverter"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

interface RowMenuProps {
  proposalId: string;
  status: ProposalStatus;
  onRejected?: () => void;
}

export function RowMenu({ proposalId, status, onRejected }: RowMenuProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [alertMsg, setAlertMsg] = useState<string | null>(null);
  const canReject = status === "ENVIADA";
  const canEdit = status === "NAO_ENVIADA" || status === "EM_PREPARACAO";

  async function handleReject(rejectionReasonItemId: string) {
    setBusy(true);
    setShowReject(false);
    try {
      await rejectProposal(proposalId, rejectionReasonItemId);
      onRejected?.();
    } catch (err) {
      setAlertMsg(
        err instanceof Error ? err.message : "Erro ao recusar proposta.",
      );
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex items-center justify-end gap-1">
        <button
          type="button"
          title="Ver detalhe"
          onClick={(e) => {
            e.stopPropagation();
            router.push(`/admin/proposals/${proposalId}`);
          }}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
        >
          <Eye className="h-4 w-4" />
        </button>
        {canEdit && (
          <button
            type="button"
            title="Editar"
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/admin/proposals/${proposalId}`);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <Pencil className="h-4 w-4" />
          </button>
        )}
        {canReject && (
          <button
            type="button"
            title="Recusar proposta"
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              setShowReject(true);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <RejectModal
        open={showReject}
        loading={busy}
        onConfirm={handleReject}
        onCancel={() => setShowReject(false)}
      />

      <AlertModal
        open={!!alertMsg}
        message={alertMsg ?? ""}
        onClose={() => setAlertMsg(null)}
      />
    </>
  );
}
