import type React from "react";

const LABEL_CLASS =
  "flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1.5";

/**
 * Passe `htmlFor` com o `id` do controlo correspondente sempre que possível —
 * é o que liga a etiqueta ao campo para leitores de ecrã. Sem `htmlFor` a
 * etiqueta não está associada a nada, por isso é renderizada como `<span>`:
 * uma `<label>` órfã anuncia uma relação que não existe.
 */
export function FieldLabel({
  children,
  optional,
  htmlFor,
}: {
  children: React.ReactNode;
  optional?: boolean;
  htmlFor?: string;
}) {
  const content = (
    <>
      {children}
      {!optional && <span className="text-red-500 font-normal">*</span>}
    </>
  );

  if (!htmlFor) return <span className={LABEL_CLASS}>{content}</span>;

  return (
    <label className={LABEL_CLASS} htmlFor={htmlFor}>
      {content}
    </label>
  );
}

export function FieldInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { className, ...rest } = props;
  return (
    <input
      {...rest}
      className={`h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 ${className ?? ""}`}
    />
  );
}

export function FieldTextarea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  const { className, ...rest } = props;
  return (
    <textarea
      {...rest}
      className={`w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 resize-none ${className ?? ""}`}
    />
  );
}

export function FieldSelect(
  props: React.SelectHTMLAttributes<HTMLSelectElement>,
) {
  const { className, ...rest } = props;
  return (
    <select
      {...rest}
      className={`h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 ${className ?? ""}`}
    />
  );
}

export function FieldError({
  msg,
  "data-testid": testId,
}: {
  msg?: string;
  "data-testid"?: string;
}) {
  if (!msg) return null;
  return (
    <p data-testid={testId} className="mt-1.5 text-xs text-red-500">
      {msg}
    </p>
  );
}
