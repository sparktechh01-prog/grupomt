"use client";

import { Check, Search, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/kpi-card";
import {
  ALL_SECTIONS,
  getUserPermissions,
  listUsers,
  type PermissionLevel,
  type PermissionSection,
  ROLE_LABEL,
  SECTION_LABEL,
  setUserPermissions,
  type User,
} from "@/lib/users-api";

// ── Cell toggle ───────────────────────────────────────────────────────────────

function AccessCell({
  active,
  saving,
  onChange,
}: {
  active: boolean;
  saving: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      disabled={saving}
      className={`mx-auto flex h-7 w-7 items-center justify-center rounded-lg transition-all duration-150 ${
        saving
          ? "cursor-wait opacity-40"
          : active
            ? "bg-primary text-white shadow-sm shadow-primary/30 hover:bg-primary/90"
            : "border-2 border-slate-200 text-slate-200 hover:border-primary/40 hover:text-primary/30"
      }`}
      aria-label={active ? "Remover acesso" : "Dar acesso"}
    >
      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
    </button>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function AdminAccessPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // activeMap: userId → Set of active sections
  const [activeMap, setActiveMap] = useState<
    Record<string, Set<PermissionSection>>
  >({});
  const [savingMap, setSavingMap] = useState<
    Record<string, Set<PermissionSection>>
  >({});

  const debounceRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listUsers({ limit: 100 });
      const filtered = res.data.filter(
        (u) => u.role !== "CLIENT" && u.role !== "SUPER_ADMIN",
      );
      setUsers(filtered);

      const results = await Promise.all(
        filtered.map((u) =>
          getUserPermissions(u.id).then((p) => ({ userId: u.id, perms: p })),
        ),
      );

      const map: Record<string, Set<PermissionSection>> = {};
      for (const { userId, perms } of results) {
        map[userId] = new Set(perms.map((p) => p.section as PermissionSection));
      }
      setActiveMap(map);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao carregar dados.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  function handleToggle(userId: string, section: PermissionSection) {
    // Optimistic toggle
    setActiveMap((prev) => {
      const next = new Set(prev[userId] ?? []);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return { ...prev, [userId]: next };
    });

    const key = `${userId}__${section}`;
    if (debounceRef.current[key]) clearTimeout(debounceRef.current[key]);

    debounceRef.current[key] = setTimeout(() => {
      setSavingMap((prev) => {
        const s = new Set(prev[userId] ?? []);
        s.add(section);
        return { ...prev, [userId]: s };
      });

      setActiveMap((current) => {
        const sections = current[userId] ?? new Set<PermissionSection>();
        const payload: {
          section: PermissionSection;
          level: PermissionLevel;
        }[] = [];
        for (const s of sections) payload.push({ section: s, level: "EDIT" });

        void setUserPermissions(userId, payload)
          .catch(() => {
            void fetchAll();
          })
          .finally(() => {
            setSavingMap((prev) => {
              const s = new Set(prev[userId] ?? []);
              s.delete(section);
              return { ...prev, [userId]: s };
            });
          });

        return current;
      });
    }, 400);
  }

  const visible = search.trim()
    ? users.filter(
        (u) =>
          u.name.toLowerCase().includes(search.toLowerCase()) ||
          u.email.toLowerCase().includes(search.toLowerCase()),
      )
    : users;

  return (
    <div className="space-y-5">
      {/* Barra de ferramentas */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar utilizadores…"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
          />
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          Alterações guardadas automaticamente
        </div>
      </div>

      {/* Erro */}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Tabela */}
      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="text-sm border-collapse w-full">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60">
                <th className="sticky left-0 bg-slate-50/60 px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 border-r border-slate-100 min-w-[200px] z-10">
                  Utilizador
                </th>
                {ALL_SECTIONS.map((s) => (
                  <th
                    key={s}
                    className="px-3 py-3.5 text-center text-xs font-semibold uppercase tracking-wide text-slate-400 min-w-[80px]"
                  >
                    {SECTION_LABEL[s]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                /* Skeleton rows */
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td className="sticky left-0 bg-white px-5 py-3.5 border-r border-slate-100 z-10">
                      <Skeleton className="h-4 w-32 mb-1.5" />
                      <Skeleton className="h-3 w-20" />
                    </td>
                    {ALL_SECTIONS.map((s) => (
                      <td key={s} className="px-3 py-3.5 text-center">
                        <div className="mx-auto h-7 w-7 rounded-lg bg-slate-100 animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : visible.length === 0 ? (
                <tr>
                  <td
                    colSpan={ALL_SECTIONS.length + 1}
                    className="px-5 py-16 text-center text-sm text-slate-400"
                  >
                    Nenhum utilizador encontrado.
                  </td>
                </tr>
              ) : (
                visible.map((user) => {
                  const active =
                    activeMap[user.id] ?? new Set<PermissionSection>();
                  const saving =
                    savingMap[user.id] ?? new Set<PermissionSection>();
                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50/50 transition-colors"
                    >
                      <td className="sticky left-0 bg-white px-5 py-3.5 border-r border-slate-100 z-10">
                        <p className="font-medium text-sm text-slate-800">
                          {user.name}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {ROLE_LABEL[user.role]}
                        </p>
                      </td>
                      {ALL_SECTIONS.map((section) => (
                        <td key={section} className="px-3 py-3.5 text-center">
                          <AccessCell
                            active={active.has(section)}
                            saving={saving.has(section)}
                            onChange={() => handleToggle(user.id, section)}
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Rodapé — legenda */}
        {!loading && visible.length > 0 && (
          <div className="flex items-center gap-4 border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
            <div className="flex items-center gap-1.5">
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-primary">
                <Check className="h-3 w-3 text-white" strokeWidth={2.5} />
              </span>
              Com acesso
            </div>
            <div className="flex items-center gap-1.5">
              <span className="flex h-5 w-5 items-center justify-center rounded-md border-2 border-slate-200" />
              Sem acesso
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
