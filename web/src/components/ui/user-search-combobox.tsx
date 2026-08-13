"use client";

import { useEffect, useRef, useState } from "react";

export interface UserSearchOption {
  id: string;
  name: string;
  email?: string;
}

interface Props {
  users: UserSearchOption[];
  value: string;
  onChange: (userId: string) => void;
  placeholder?: string;
  emptyLabel?: string;
}

/** Combobox de pesquisa sobre uma lista de utilizadores já carregada (filtragem local). */
export function UserSearchCombobox({
  users,
  value,
  onChange,
  placeholder,
  emptyLabel = "Sem responsável",
}: Props) {
  const selected = users.find((u) => u.id === value);
  const [search, setSearch] = useState(selected?.name ?? "");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearch(selected?.name ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const filtered = search.trim()
    ? users.filter((u) =>
        u.name.toLowerCase().includes(search.trim().toLowerCase()),
      )
    : users;

  return (
    <div ref={ref} className="relative">
      <input
        type="text"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setOpen(true);
          if (!e.target.value) onChange("");
        }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder ?? "Pesquisar responsável…"}
        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20"
      />
      {open && (
        <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden max-h-56 overflow-y-auto">
          <button
            type="button"
            onMouseDown={() => {
              onChange("");
              setSearch("");
              setOpen(false);
            }}
            className="w-full px-3 py-2 text-left text-sm text-slate-500 hover:bg-slate-50 border-b border-slate-100"
          >
            {emptyLabel}
          </button>
          {filtered.map((u) => (
            <button
              key={u.id}
              type="button"
              onMouseDown={() => {
                onChange(u.id);
                setSearch(u.name);
                setOpen(false);
              }}
              className={`w-full px-3 py-2 text-left text-sm hover:bg-slate-50 transition-colors ${
                value === u.id
                  ? "bg-primary/5 text-primary font-medium"
                  : "text-slate-700"
              }`}
            >
              {u.name}
              {u.email && (
                <span className="ml-2 text-xs text-slate-400">{u.email}</span>
              )}
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="px-3 py-2 text-sm text-slate-400">
              Nenhum utilizador encontrado
            </div>
          )}
        </div>
      )}
    </div>
  );
}
