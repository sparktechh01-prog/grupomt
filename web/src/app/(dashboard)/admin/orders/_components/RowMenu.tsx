"use client";

import { ArrowRightLeft, Eye, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertModal } from "@/components/ui/alert-modal";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { updateLeadStatus } from "@/lib/leads-api";
import { createProposalFromLead } from "@/lib/proposals-api";

interface RowMenuProps {
  leadId: string;
  eventName: string;
  canEdit: boolean;
  canConvert: boolean;
  canCancel: boolean;
  onCancelled?: () => void;
  onConverted?: () => void;
}

export function RowMenu({
  leadId,
  eventName,
  canEdit,
  canConvert,
  canCancel,
  onCancelled,
  onConverted,
}: RowMenuProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    "convert" | "cancel" | null
  >(null);
  const [alertMsg, setAlertMsg] = useState<string | null>(null);

  async function handleConvert() {
    setBusy(true);
    setConfirmAction(null);
    try {
      const proposal = await createProposalFromLead(leadId, {
        title: eventName,
      });
      onConverted?.();
      router.push(`/admin/proposals/${proposal.id}`);
    } catch (err) {
      setAlertMsg(
        err instanceof Error ? err.message : "Erro ao converter pedido.",
      );
      setBusy(false);
    }
  }

  async function handleCancel() {
    setBusy(true);
    setConfirmAction(null);
    try {
      await updateLeadStatus(leadId, "CANCELLED");
      onCancelled?.();
    } catch (err) {
      setAlertMsg(
        err instanceof Error ? err.message : "Erro ao cancelar pedido.",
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
            router.push(`/admin/orders/${leadId}`);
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
              router.push(`/admin/orders/${leadId}/edit`);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <Pencil className="h-4 w-4" />
          </button>
        )}
        {canConvert && (
          <button
            type="button"
            title="Converter em proposta"
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              setConfirmAction("convert");
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50 transition-colors"
          >
            <ArrowRightLeft className="h-4 w-4" />
          </button>
        )}
        {canCancel && (
          <button
            type="button"
            title="Cancelar pedido"
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              setConfirmAction("cancel");
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <ConfirmModal
        open={confirmAction === "convert"}
        title="Converter em proposta"
        message={`Converter o pedido "${eventName}" numa nova proposta?`}
        confirmLabel="Converter"
        variant="default"
        loading={busy}
        onConfirm={handleConvert}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmModal
        open={confirmAction === "cancel"}
        title="Cancelar pedido"
        message={`Cancelar o pedido "${eventName}"? Esta acção não pode ser desfeita.`}
        confirmLabel="Cancelar pedido"
        variant="danger"
        loading={busy}
        onConfirm={handleCancel}
        onCancel={() => setConfirmAction(null)}
      />

      <AlertModal
        open={!!alertMsg}
        message={alertMsg ?? ""}
        onClose={() => setAlertMsg(null)}
      />
    </>
  );
}
