"use client";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Paperclip,
  Pencil,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { FilePreviewModal } from "@/components/ui/file-preview-modal";
import {
  type AttendanceRecord,
  type AttendanceSheet,
  type AttendanceStatus,
  createAttendance,
  deleteAttendanceSheet,
  listAttendance,
  listAttendanceSheets,
  renameAttendanceSheet,
  updateAttendanceWithDoc,
  uploadAttendanceSheet,
} from "@/lib/attendance-api";
import { listStaff } from "@/lib/staff-api";
import type { StaffListItem } from "@/lib/types";

// ── Date helpers ──────────────────────────────────────────────────────────

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(d.getDate() + n);
  return r;
}
function isSameDay(a: Date, b: Date) {
  return ymd(a) === ymd(b);
}
function isSameMonth(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}
function isWeekend(d: Date) {
  return d.getDay() === 0 || d.getDay() === 6;
}

function buildGrid(month: Date): Date[][] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const dow = first.getDay();
  const offset = dow === 0 ? 6 : dow - 1;
  const start = addDays(first, -offset);
  return Array.from({ length: 6 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)),
  );
}

function countWorkdays(month: Date, upTo: Date): number {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const limit = upTo < last ? upTo : last;
  let count = 0;
  for (let d = new Date(first); d <= limit; d = addDays(d, 1)) {
    if (!isWeekend(d)) count++;
  }
  return count;
}

function fmtDate(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("pt-MZ", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
}

const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

// ── Configurações ─────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  AttendanceStatus,
  { label: string; cellClass: string; dotClass: string; btnClass: string }
> = {
  PRESENT: {
    label: "Presente",
    cellClass: "bg-emerald-100 text-emerald-800",
    dotClass: "bg-emerald-500",
    btnClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  LATE: {
    label: "Chegada tarde",
    cellClass: "bg-sky-100 text-sky-800",
    dotClass: "bg-sky-500",
    btnClass: "bg-sky-50 text-sky-800 border-sky-200",
  },
  ABSENT_JUSTIFIED: {
    label: "Falta justificada",
    cellClass: "bg-amber-100 text-amber-800",
    dotClass: "bg-amber-500",
    btnClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  ABSENT_UNJUSTIFIED: {
    label: "Falta injustificada",
    cellClass: "bg-red-100 text-red-800",
    dotClass: "bg-red-500",
    btnClass: "bg-red-50 text-red-800 border-red-200",
  },
  DAY_OFF: {
    label: "Folga",
    cellClass: "bg-slate-100 text-slate-600",
    dotClass: "bg-slate-400",
    btnClass: "bg-slate-50 text-slate-600 border-slate-200",
  },
  VACATION: {
    label: "Férias",
    cellClass: "bg-indigo-100 text-indigo-800",
    dotClass: "bg-indigo-400",
    btnClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
};

const DAYS_PT = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

// ── Modal de registo ──────────────────────────────────────────────────────

interface EditingState {
  date: string;
  status: AttendanceStatus | "";
  overtimeHours: string;
  notes: string;
  existingDocUrl: string | null;
  existingDocName: string | null;
}

function RecordModal({
  editing,
  staffName,
  saving,
  onSave,
  onClose,
}: {
  editing: EditingState;
  staffName: string;
  saving: boolean;
  onSave: (
    data: EditingState,
    justificationDoc: File | null,
    justificationDocName: string,
  ) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<EditingState>(editing);
  const [justificationDoc, setJustificationDoc] = useState<File | null>(null);
  const [docName, setDocName] = useState("");
  const [preview, setPreview] = useState<{
    url: string;
    name: string;
    mimeType?: string | null;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const showDocUpload = form.status === "ABSENT_JUSTIFIED";

  function handleDocSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setJustificationDoc(file);
    setDocName(file.name.replace(/\.[^/.]+$/, ""));
  }

  function removeDoc() {
    setJustificationDoc(null);
    setDocName("");
    if (fileRef.current) fileRef.current.value = "";
  }

  const effectiveDocName =
    docName.trim() || justificationDoc?.name || form.existingDocName || "";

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

      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[1px]"
        onClick={onClose}
      >
        <div
          className="w-96 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xl space-y-4"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Cabeçalho */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Registar assiduidade
              </h3>
              <p className="text-xs text-slate-400 mt-0.5 capitalize">
                {fmtDate(form.date)}
              </p>
              <p className="text-xs font-medium text-slate-600 mt-0.5">
                {staffName}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Estado */}
          <div className="space-y-1.5">
            {(
              Object.entries(STATUS_CONFIG) as [
                AttendanceStatus,
                (typeof STATUS_CONFIG)[AttendanceStatus],
              ][]
            ).map(([key, cfg]) => (
              <button
                key={key}
                type="button"
                onClick={() => setForm((f) => ({ ...f, status: key }))}
                className={`w-full flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium border transition-colors ${
                  form.status === key
                    ? cfg.btnClass
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${cfg.dotClass}`}
                />
                {cfg.label}
              </button>
            ))}
          </div>

          {/* Documento de justificação — só para falta justificada */}
          {showDocUpload && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-2">
              <p className="text-xs font-medium text-amber-700 flex items-center gap-1.5">
                <Paperclip className="h-3.5 w-3.5" /> Documento de justificação
              </p>

              <input
                ref={fileRef}
                type="file"
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                onChange={handleDocSelect}
              />

              {/* Documento existente (sem novo ficheiro seleccionado) */}
              {form.existingDocUrl && !justificationDoc && (
                <div className="flex items-center gap-2 rounded-lg bg-white border border-amber-200 px-2.5 py-1.5">
                  <Paperclip className="h-3 w-3 text-amber-500 shrink-0" />
                  <span className="flex-1 text-xs text-slate-700 truncate">
                    {form.existingDocName ?? "Documento"}
                  </span>
                  <button
                    type="button"
                    title="Pré-visualizar"
                    onClick={() =>
                      setPreview({
                        url: form.existingDocUrl!,
                        name: form.existingDocName ?? "Documento",
                      })
                    }
                    className="text-slate-400 hover:text-primary transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                  <a
                    href={form.existingDocUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-slate-400 hover:text-slate-600 transition-colors"
                    title="Abrir"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              {/* Novo ficheiro seleccionado */}
              {justificationDoc && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 rounded-lg bg-white border border-amber-200 px-2.5 py-1.5">
                    <Paperclip className="h-3 w-3 text-amber-500 shrink-0" />
                    <span className="flex-1 text-xs text-slate-500 truncate">
                      {justificationDoc.name}
                    </span>
                    <button
                      type="button"
                      onClick={removeDoc}
                      className="text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    placeholder="Nome do documento…"
                    className="w-full h-7 rounded-lg border border-amber-200 bg-white px-2.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300"
                  />
                </div>
              )}

              {!justificationDoc && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex items-center gap-1.5 w-full rounded-lg border border-dashed border-amber-300 bg-white px-3 py-1.5 text-xs text-amber-600 hover:bg-amber-50 transition-colors"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {form.existingDocUrl
                    ? "Substituir documento"
                    : "Anexar atestado / declaração…"}
                </button>
              )}
            </div>
          )}

          {/* Horas extra */}
          <div>
            <label className="block text-xs text-slate-500 mb-1">
              Horas extra <span className="text-slate-300">(opcional)</span>
            </label>
            <input
              type="number"
              min="0"
              max="24"
              step="0.5"
              placeholder="0"
              value={form.overtimeHours}
              onChange={(e) =>
                setForm((f) => ({ ...f, overtimeHours: e.target.value }))
              }
              className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
            />
          </div>

          {/* Notas */}
          <div>
            <label className="block text-xs text-slate-500 mb-1">
              Notas <span className="text-slate-300">(opcional)</span>
            </label>
            <textarea
              rows={2}
              placeholder="Ex: Gala BCI — montagem"
              value={form.notes}
              onChange={(e) =>
                setForm((f) => ({ ...f, notes: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
            />
          </div>

          {/* Acções */}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 rounded-xl border border-slate-200 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-40"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!form.status || saving}
              onClick={() =>
                form.status && onSave(form, justificationDoc, effectiveDocName)
              }
              className="flex-1 rounded-xl bg-primary py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {saving ? "A guardar…" : "Guardar"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Célula de dia ─────────────────────────────────────────────────────────

function DayCell({
  day,
  record,
  inMonth,
  isToday,
  isFuture,
  onClick,
}: {
  day: Date;
  record?: AttendanceRecord;
  inMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
  onClick?: () => void;
}) {
  const wknd = isWeekend(day);
  const registrable = inMonth && !wknd && !isFuture && !!onClick;

  let cellClass = "bg-white text-slate-200";
  if (!inMonth)
    cellClass = "bg-transparent text-transparent pointer-events-none";
  else if (wknd) cellClass = "bg-slate-50 text-slate-300";
  else if (isFuture) cellClass = "bg-white text-slate-300";
  else if (record) cellClass = STATUS_CONFIG[record.status].cellClass;
  else cellClass = "bg-slate-50/80 text-slate-400";

  return (
    <div
      onClick={registrable ? onClick : undefined}
      className={`relative flex flex-col items-center justify-center rounded-xl aspect-square select-none transition-colors ${cellClass} ${
        isToday && inMonth ? "ring-2 ring-primary ring-offset-1" : ""
      } ${registrable ? "cursor-pointer hover:brightness-95 active:scale-95" : ""}`}
    >
      <span className="text-xs font-medium leading-none">
        {inMonth ? day.getDate() : ""}
      </span>
      {record?.overtimeHours && inMonth && !wknd && (
        <span className="text-[9px] mt-0.5 opacity-70 leading-none">
          +{Number(record.overtimeHours)}h
        </span>
      )}
      {record?.justificationDocUrl && inMonth && (
        <span
          className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-amber-500"
          title="Documento anexado"
        />
      )}
    </div>
  );
}

// ── Secção de folha mensal ────────────────────────────────────────────────

function AttendanceSheetSection({
  staffId,
  month,
}: {
  staffId: string;
  month: Date;
}) {
  const year = month.getFullYear();
  const mon = month.getMonth() + 1;
  const label = `${MONTH_NAMES[month.getMonth()]} ${year}`;

  const [sheets, setSheets] = useState<AttendanceSheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingName, setPendingName] = useState("");
  const [preview, setPreview] = useState<{
    url: string;
    name: string;
    mimeType?: string | null;
  } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AttendanceSheet | null>(
    null,
  );
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    listAttendanceSheets(staffId, year, mon)
      .then(setSheets)
      .catch(() => setSheets([]))
      .finally(() => setLoading(false));
  }, [staffId, year, mon]);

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

  async function confirmUpload() {
    if (!pendingFile) return;
    setUploading(true);
    setError(null);
    try {
      const uploaded = await uploadAttendanceSheet(
        staffId,
        year,
        mon,
        pendingFile,
        pendingName.trim() || undefined,
      );
      setSheets((prev) => [uploaded, ...prev]);
      setPendingFile(null);
      setPendingName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar.");
    } finally {
      setUploading(false);
    }
  }

  function startRename(sheet: AttendanceSheet) {
    setEditingId(sheet.id);
    setEditName(sheet.fileName);
  }

  function cancelRename() {
    setEditingId(null);
    setEditName("");
  }

  async function saveRename() {
    if (!editingId) return;
    const name = editName.trim();
    if (!name) return;
    setSavingName(true);
    setError(null);
    try {
      const updated = await renameAttendanceSheet(editingId, name);
      setSheets((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setEditingId(null);
      setEditName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao renomear.");
    } finally {
      setSavingName(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteAttendanceSheet(deleteTarget.id);
      setSheets((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao remover.");
    } finally {
      setDeleting(false);
    }
  }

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
        message={
          deleteTarget
            ? `Remover «${deleteTarget.fileName}»? Esta acção não pode ser anulada.`
            : ""
        }
        confirmLabel="Remover"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-700">
              Lista de presenças assinada
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">{label}</p>
          </div>
          {!pendingFile && (
            <>
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileSelect}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 h-8 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
              >
                <Upload className="h-3.5 w-3.5" />
                {sheets.length > 0 ? "Adicionar" : "Carregar lista"}
              </button>
            </>
          )}
        </div>

        {error && <p className="text-xs text-red-500">{error}</p>}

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
                onClick={confirmUpload}
                disabled={uploading}
                className="flex-1 h-7 rounded-lg bg-primary text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {uploading ? "A carregar…" : "Confirmar"}
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <p className="text-xs text-slate-400">A verificar…</p>
        ) : sheets.length > 0 ? (
          <div className="space-y-2">
            {sheets.map((sheet) => (
              <div
                key={sheet.id}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <Paperclip className="h-4 w-4 text-slate-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  {editingId === sheet.id ? (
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
                        disabled={savingName || !editName.trim()}
                        onClick={saveRename}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-emerald-600 hover:bg-emerald-50 disabled:opacity-40 transition-colors"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Cancelar"
                        disabled={savingName}
                        onClick={cancelRename}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 transition-colors"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm font-medium text-slate-800 truncate">
                        {sheet.fileName}
                      </p>
                      {sheet.uploadedBy && (
                        <p className="text-xs text-slate-400 mt-0.5">
                          Carregado por {sheet.uploadedBy.name}
                        </p>
                      )}
                    </>
                  )}
                </div>
                {editingId !== sheet.id && (
                  <>
                    <button
                      type="button"
                      title="Renomear"
                      onClick={() => startRename(sheet)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="Pré-visualizar"
                      onClick={() =>
                        setPreview({
                          url: sheet.fileUrl,
                          name: sheet.fileName,
                          mimeType: sheet.mimeType,
                        })
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-primary transition-colors"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <a
                      href={sheet.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                      title="Abrir"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sheet)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                      title="Remover"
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
            <p className="text-xs text-slate-400">
              Nenhuma lista carregada para {label}.
            </p>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-2 text-xs text-primary hover:underline"
            >
              Carregar agora
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}

// ── Página ────────────────────────────────────────────────────────────────

export default function AttendancePage() {
  const today = new Date();

  const [staff, setStaff] = useState<StaffListItem[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [month, setMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loadingRec, setLoadingRec] = useState(false);
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setLoadingStaff(true);
    listStaff({ limit: 100, active: true })
      .then((res) => {
        setStaff(res.data);
        if (res.data.length > 0) setSelectedId(res.data[0].id);
      })
      .catch(() => {})
      .finally(() => setLoadingStaff(false));
  }, []);

  const fetchRecords = useCallback(async () => {
    if (!selectedId) return;
    setLoadingRec(true);
    const year = month.getFullYear();
    const m = month.getMonth() + 1;
    const from = `${year}-${String(m).padStart(2, "0")}-01`;
    const last = new Date(year, m, 0).getDate();
    const to = `${year}-${String(m).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
    try {
      const res = await listAttendance({
        staffId: selectedId,
        from,
        to,
        limit: 100,
      });
      setRecords(res.data);
    } finally {
      setLoadingRec(false);
    }
  }, [selectedId, month]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const filteredStaff = staff.filter(
    (s) =>
      !search ||
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.role.toLowerCase().includes(search.toLowerCase()),
  );

  const selected = staff.find((s) => s.id === selectedId) ?? null;

  const recordByDate: Record<string, AttendanceRecord> = Object.fromEntries(
    records.map((r) => [r.date.slice(0, 10), r]),
  );

  const present = records.filter((r) => r.status === "PRESENT").length;
  const late = records.filter((r) => r.status === "LATE").length;
  const justified = records.filter(
    (r) => r.status === "ABSENT_JUSTIFIED",
  ).length;
  const unjustified = records.filter(
    (r) => r.status === "ABSENT_UNJUSTIFIED",
  ).length;
  const vacation = records.filter((r) => r.status === "VACATION").length;
  const overtime = records.reduce(
    (sum, r) => sum + (r.overtimeHours ? Number(r.overtimeHours) : 0),
    0,
  );
  const workdays = countWorkdays(month, today);

  const grid = buildGrid(month);
  const monthLabel = month.toLocaleDateString("pt-MZ", {
    month: "long",
    year: "numeric",
  });

  function openEdit(dateStr: string) {
    const existing = recordByDate[dateStr];
    setSaveError(null);
    setEditing({
      date: dateStr,
      status: existing?.status ?? "",
      overtimeHours:
        existing?.overtimeHours != null
          ? String(Number(existing.overtimeHours))
          : "",
      notes: existing?.notes ?? "",
      existingDocUrl: existing?.justificationDocUrl ?? null,
      existingDocName: existing?.justificationDocName ?? null,
    });
  }

  async function saveRecord(
    data: EditingState,
    justificationDoc: File | null,
    justificationDocName: string,
  ) {
    if (!data.status || !selectedId) return;
    setSaving(true);
    setSaveError(null);
    try {
      const existing = recordByDate[data.date];
      const docName = justificationDocName.trim() || undefined;
      const payload = {
        status: data.status,
        overtimeHours: data.overtimeHours ? Number(data.overtimeHours) : null,
        notes: data.notes.trim() || null,
        ...(docName && { justificationDocName: docName }),
      };

      if (existing) {
        await updateAttendanceWithDoc(
          existing.id,
          payload,
          justificationDoc ?? undefined,
        );
      } else {
        await createAttendance(
          {
            staffId: selectedId,
            date: data.date,
            status: data.status,
            isWeekend: false,
            overtimeHours: data.overtimeHours
              ? Number(data.overtimeHours)
              : undefined,
            notes: data.notes.trim() || undefined,
            ...(docName && { justificationDocName: docName }),
          },
          justificationDoc ?? undefined,
        );
      }
      setEditing(null);
      await fetchRecords();
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : "Erro ao guardar registo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {editing && (
        <RecordModal
          editing={editing}
          staffName={selected?.fullName ?? ""}
          saving={saving}
          onSave={saveRecord}
          onClose={() => {
            setEditing(null);
            setSaveError(null);
          }}
        />
      )}

      {saveError && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {saveError}
        </div>
      )}

      <div className="flex gap-5 items-start">
        {/* ── Lista de colaboradores ── */}
        <div className="w-64 shrink-0 rounded-2xl border border-slate-200/80 bg-white overflow-hidden self-start sticky top-6">
          <div className="p-3 border-b border-slate-100">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pesquisar…"
                className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
              />
            </div>
          </div>

          <div
            className="overflow-y-auto"
            style={{ maxHeight: "calc(100vh - 14rem)" }}
          >
            {loadingStaff ? (
              <p className="px-4 py-6 text-center text-xs text-slate-400">
                A carregar…
              </p>
            ) : filteredStaff.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-400">
                Nenhum resultado.
              </p>
            ) : (
              filteredStaff.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors border-b border-slate-50 last:border-b-0 ${
                    s.id === selectedId ? "bg-primary/5" : "hover:bg-slate-50"
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      s.id === selectedId
                        ? "bg-primary text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {s.fullName
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${s.id === selectedId ? "text-primary" : "text-slate-800"}`}
                    >
                      {s.fullName}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{s.role}</p>
                  </div>
                  {!s.active && (
                    <span className="ml-auto shrink-0 text-[10px] text-slate-400 bg-slate-100 rounded-full px-1.5 py-0.5">
                      Inactivo
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* ── Área principal ── */}
        <div className="flex-1 min-w-0 space-y-5">
          {selected && (
            <>
              {/* Cabeçalho do colaborador */}
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {selected.fullName
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")}
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {selected.fullName}
                  </h2>
                  <p className="text-sm text-slate-400">{selected.role}</p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      selected.employmentType === "EMPLOYEE"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {selected.employmentType === "EMPLOYEE"
                      ? "Efectivo"
                      : "Freelancer"}
                  </span>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      selected.active
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    {selected.active ? "Activo" : "Inactivo"}
                  </span>
                </div>
              </div>

              {/* Resumo */}
              <div className="grid grid-cols-5 gap-3">
                <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3">
                  <p className="text-xs text-slate-400">Dias úteis</p>
                  <p className="text-xl font-bold text-slate-900 mt-0.5">
                    {workdays}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3">
                  <p className="text-xs text-emerald-600">
                    Presente{late > 0 ? " / Tarde" : ""}
                  </p>
                  <p className="text-xl font-bold text-emerald-700 mt-0.5">
                    {present}
                    {late > 0 ? ` / ${late}` : ""}
                  </p>
                </div>
                <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3">
                  <p className="text-xs text-red-600">Faltas</p>
                  <p className="text-xl font-bold text-red-700 mt-0.5">
                    {justified + unjustified}
                  </p>
                  {justified > 0 && unjustified > 0 && (
                    <p className="text-[10px] text-red-400 mt-0.5">
                      {justified}J / {unjustified}IJ
                    </p>
                  )}
                </div>
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50 px-4 py-3">
                  <p className="text-xs text-indigo-600">Folga / Férias</p>
                  <p className="text-xl font-bold text-indigo-700 mt-0.5">
                    {vacation}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3">
                  <p className="text-xs text-slate-400">Horas extra</p>
                  <p className="text-xl font-bold text-slate-900 mt-0.5">
                    {overtime}h
                  </p>
                </div>
              </div>

              {/* Calendário */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-4">
                {/* Navegação + legenda */}
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setMonth(
                          (m) => new Date(m.getFullYear(), m.getMonth() - 1, 1),
                        )
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 transition-colors"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setMonth(
                          (m) => new Date(m.getFullYear(), m.getMonth() + 1, 1),
                        )
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 transition-colors"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-700 capitalize">
                    {monthLabel}
                  </h3>
                  {loadingRec && (
                    <span className="text-xs text-slate-400">A carregar…</span>
                  )}
                  {!loadingRec && (
                    <p className="text-xs text-slate-400">
                      Clique num dia para registar
                    </p>
                  )}

                  <div className="ml-auto flex items-center gap-3 flex-wrap">
                    {(
                      Object.entries(STATUS_CONFIG) as [
                        AttendanceStatus,
                        (typeof STATUS_CONFIG)[AttendanceStatus],
                      ][]
                    ).map(([, cfg]) => (
                      <div
                        key={cfg.label}
                        className="flex items-center gap-1.5"
                      >
                        <div
                          className={`h-2.5 w-2.5 rounded-full ${cfg.dotClass}`}
                        />
                        <span className="text-xs text-slate-500">
                          {cfg.label}
                        </span>
                      </div>
                    ))}
                    <div className="flex items-center gap-1.5">
                      <div className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                      <span className="text-xs text-slate-500">
                        Fim de semana
                      </span>
                    </div>
                  </div>
                </div>

                {/* Grelha */}
                <div>
                  <div className="grid grid-cols-7 gap-1.5 mb-1.5">
                    {DAYS_PT.map((d) => (
                      <div
                        key={d}
                        className="text-center text-xs font-semibold text-slate-400 uppercase tracking-wide py-1"
                      >
                        {d}
                      </div>
                    ))}
                  </div>
                  {grid.map((week, wi) => (
                    <div
                      key={wi}
                      className="grid grid-cols-7 gap-1.5 mb-1.5 last:mb-0"
                    >
                      {week.map((day) => {
                        const inMonth = isSameMonth(day, month);
                        const isFuture = day > today && !isSameDay(day, today);
                        const dateStr = ymd(day);
                        return (
                          <DayCell
                            key={dateStr}
                            day={day}
                            record={inMonth ? recordByDate[dateStr] : undefined}
                            inMonth={inMonth}
                            isToday={isSameDay(day, today)}
                            isFuture={isFuture}
                            onClick={
                              inMonth && !isWeekend(day) && !isFuture
                                ? () => openEdit(dateStr)
                                : undefined
                            }
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Legenda do ponto de documento */}
                {records.some((r) => r.justificationDocUrl) && (
                  <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                    <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                    <span className="text-xs text-slate-400">
                      Documento de justificação anexado
                    </span>
                  </div>
                )}
              </div>

              {/* Lista de presenças assinada */}
              <AttendanceSheetSection staffId={selected.id} month={month} />
            </>
          )}

          {!loadingStaff && !selected && (
            <p className="text-center py-20 text-sm text-slate-400">
              Seleccione um colaborador.
            </p>
          )}
        </div>
      </div>
    </>
  );
}
