"use client";

import { ExternalLink, Paperclip, X } from "lucide-react";
import { useEffect } from "react";

function fileExt(...sources: (string | null | undefined)[]) {
  for (const s of sources) {
    if (!s) continue;
    const clean = s.split("?")[0].split("#")[0];
    const ext = clean.split(".").pop()?.toLowerCase();
    if (ext && ext !== clean.toLowerCase() && ext.length <= 5) return ext;
  }
  return "";
}

export function FilePreviewModal({
  url,
  name,
  mimeType,
  onClose,
}: {
  url: string;
  name: string;
  mimeType?: string | null;
  onClose: () => void;
}) {
  const ext = fileExt(name, url);
  const isImage =
    mimeType?.startsWith("image/") ||
    ["jpg", "jpeg", "png", "gif", "webp", "bmp"].includes(ext);
  const isPdf = mimeType === "application/pdf" || ext === "pdf";

  // Este modal não tinha qualquer forma de fechar por teclado — só clique no
  // backdrop e no botão X.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Pré-visualização de ${name}`}
    >
      {/* Backdrop: clique fecha, mas Escape e o botão X cobrem o caso
          acessível — fica fora da árvore de acessibilidade. */}
      <div
        className="absolute inset-0 bg-black/60"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        className="relative w-full max-w-4xl flex flex-col rounded-2xl bg-white shadow-2xl overflow-hidden"
        style={{ maxHeight: "90vh" }}
      >
        <div className="flex items-center gap-3 px-5 py-3 border-b border-slate-100 shrink-0">
          <Paperclip className="h-4 w-4 text-slate-400 shrink-0" />
          <p className="flex-1 text-sm font-medium text-slate-900 truncate">
            {name}
          </p>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors shrink-0"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Abrir
          </a>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto bg-slate-100 min-h-0">
          {isImage ? (
            <div className="flex items-center justify-center p-6 min-h-64">
              {/* Anexo carregado pelo utilizador: dimensões desconhecidas e
                  origem externa (blob storage). next/image exigiria width e
                  height conhecidos, ou `fill` com contentor dimensionado, e o
                  domínio configurado em next.config — nenhum se aplica a um
                  ficheiro arbitrário. */}
              {/* biome-ignore lint/performance/noImgElement: anexo de dimensões desconhecidas, ver acima */}
              <img
                src={url}
                alt={name}
                className="max-w-full max-h-full object-contain rounded-lg shadow"
              />
            </div>
          ) : isPdf ? (
            <iframe src={url} title={name} className="w-full min-h-[70vh]" />
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 py-20">
              <Paperclip className="h-10 w-10 text-slate-300" />
              <p className="text-sm text-slate-400">
                Pré-visualização não disponível para este tipo de ficheiro.
              </p>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-primary hover:underline"
              >
                Abrir ficheiro
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
