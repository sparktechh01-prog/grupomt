"use client";

import {
  Check,
  ExternalLink,
  Eye,
  Paperclip,
  Pencil,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { FilePreviewModal } from "@/components/ui/file-preview-modal";

export interface PendingAttachment {
  id: string;
  file: File;
  displayName: string;
  previewUrl: string;
}

interface MultiFileUploadProps {
  files: PendingAttachment[];
  onChange: (files: PendingAttachment[]) => void;
  accept?: string;
  emptyLabel?: string;
  addLabel?: string;
}

/** Upload local no estilo da assiduidade: confirmar nome, preview, renomear, abrir, eliminar. */
export function MultiFileUpload({
  files,
  onChange,
  accept = ".pdf,.jpg,.jpeg,.png,.doc,.docx",
  emptyLabel = "Nenhum ficheiro anexado.",
  addLabel,
}: MultiFileUploadProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingName, setPendingName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<PendingAttachment | null>(
    null,
  );
  const [preview, setPreview] = useState<{
    url: string;
    name: string;
    mimeType: string;
  } | null>(null);

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPendingFile(file);
    setPendingName(file.name.replace(/\.[^/.]+$/, ""));
  }

  function cancelPending() {
    setPendingFile(null);
    setPendingName("");
  }

  function confirmPending() {
    if (!pendingFile) return;
    const added: PendingAttachment = {
      id: crypto.randomUUID(),
      file: pendingFile,
      displayName:
        pendingName.trim() || pendingFile.name.replace(/\.[^/.]+$/, ""),
      previewUrl: URL.createObjectURL(pendingFile),
    };
    onChange([...files, added]);
    setPendingFile(null);
    setPendingName("");
  }

  function startRename(item: PendingAttachment) {
    setEditingId(item.id);
    setEditName(item.displayName);
  }

  function cancelRename() {
    setEditingId(null);
    setEditName("");
  }

  function saveRename() {
    if (!editingId) return;
    const name = editName.trim();
    if (!name) return;
    onChange(
      files.map((f) => (f.id === editingId ? { ...f, displayName: name } : f)),
    );
    setEditingId(null);
    setEditName("");
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    URL.revokeObjectURL(deleteTarget.previewUrl);
    onChange(files.filter((f) => f.id !== deleteTarget.id));
    setDeleteTarget(null);
  }

  const buttonLabel =
    addLabel ?? (files.length > 0 ? "Adicionar" : "Anexar ficheiro");

  return (
    <>
      {preview && (
        <FilePreviewModal
          url={preview.url}
          name={preview.name}
          mimeType={preview.mimeType}
          onClose={() => setPreview(null)}
        />
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Remover documento"
        message={deleteTarget ? `Remover «${deleteTarget.displayName}»?` : ""}
        confirmLabel="Remover"
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <div className="space-y-3">
        <div className="flex items-center justify-end">
          {!pendingFile && (
            <>
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                accept={accept}
                onChange={handleFileSelect}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 h-8 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <Upload className="h-3.5 w-3.5" />
                {buttonLabel}
              </button>
            </>
          )}
        </div>

        {pendingFile && (
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-2">
            <div className="flex items-center gap-2">
              <Paperclip className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="flex-1 text-xs text-slate-500 truncate">
                {pendingFile.name}
              </span>
              <button
                type="button"
                onClick={cancelPending}
                className="text-slate-400 hover:text-red-500 transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <input
              type="text"
              value={pendingName}
              onChange={(e) => setPendingName(e.target.value)}
              placeholder="Nome do documento…"
              className="w-full h-7 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={cancelPending}
                className="flex-1 h-7 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmPending}
                className="flex-1 h-7 rounded-lg bg-primary text-xs font-medium text-white hover:bg-primary/90 transition-colors"
              >
                Confirmar
              </button>
            </div>
          </div>
        )}

        {files.length > 0 ? (
          <div className="space-y-2">
            {files.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <Paperclip className="h-4 w-4 text-slate-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  {editingId === item.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveRename();
                          if (e.key === "Escape") cancelRename();
                        }}
                        autoFocus
                        className="flex-1 h-7 min-w-0 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <button
                        type="button"
                        title="Guardar"
                        disabled={!editName.trim()}
                        onClick={saveRename}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-emerald-600 hover:bg-emerald-50 disabled:opacity-40 transition-colors"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Cancelar"
                        onClick={cancelRename}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 transition-colors"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm font-medium text-slate-800 truncate">
                        {item.displayName}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5 truncate">
                        {item.file.name}
                      </p>
                    </>
                  )}
                </div>
                {editingId !== item.id && (
                  <>
                    <button
                      type="button"
                      title="Renomear"
                      onClick={() => startRename(item)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="Pré-visualizar"
                      onClick={() =>
                        setPreview({
                          url: item.previewUrl,
                          name: item.displayName,
                          mimeType: item.file.type,
                        })
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-primary transition-colors"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <a
                      href={item.previewUrl}
                      target="_blank"
                      rel="noreferrer"
                      title="Abrir"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      title="Remover"
                      onClick={() => setDeleteTarget(item)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        ) : !pendingFile ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-5 text-center">
            <p className="text-xs text-slate-400">{emptyLabel}</p>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-2 text-xs text-primary hover:underline"
            >
              Anexar agora
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}
