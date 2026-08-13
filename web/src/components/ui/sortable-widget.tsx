"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";

interface Props {
  id: string;
  label: string;
  size: "full" | "half";
  isDragMode: boolean;
  children: React.ReactNode;
}

export function SortableWidget({
  id,
  label,
  size,
  isDragMode,
  children,
}: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition: transition ?? "transform 200ms ease",
        gridColumn: size === "full" ? "span 2" : undefined,
      }}
      className={`relative group ${isDragging ? "opacity-40" : ""}`}
    >
      {isDragMode && (
        <button
          {...attributes}
          {...listeners}
          type="button"
          aria-label={`Mover ${label}`}
          className="absolute top-3 right-3 z-20 flex h-7 w-7 cursor-grab active:cursor-grabbing items-center justify-center rounded-lg bg-white shadow-sm border border-slate-200 text-slate-400 hover:text-slate-600 hover:border-slate-300 transition-all opacity-0 group-hover:opacity-100"
        >
          <GripVertical className="h-4 w-4" />
        </button>
      )}
      {children}
    </div>
  );
}

export function WidgetGhost({ label }: { label: string }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-primary/30 bg-primary/5 h-24 flex items-center justify-center text-sm font-medium text-primary/50">
      {label}
    </div>
  );
}
