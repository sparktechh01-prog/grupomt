"use client";

import { Building2, LogOut, Mail, Phone, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  DEFAULT_ERROR_MESSAGE,
  PortalError,
  PortalLoading,
} from "@/components/portal/PortalStates";
import { ApiError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { getMyProfile, type PortalProfile } from "@/lib/portal-api";

export default function PortalProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<PortalProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function handleLogout() {
    await authClient.signOut();
    router.push("/portal/login");
    router.refresh();
  }

  useEffect(() => {
    let cancelled = false;
    getMyProfile()
      .then((data) => {
        if (!cancelled) setProfile(data);
      })
      .catch((err) => {
        if (!cancelled)
          setError(
            err instanceof ApiError ? err.message : DEFAULT_ERROR_MESSAGE,
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-5">
      {loading ? (
        <PortalLoading />
      ) : error || !profile ? (
        <PortalError message={error ?? "Perfil não encontrado."} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Cartão de identidade */}
          <div className="lg:col-span-1 rounded-2xl border border-slate-200/80 bg-white p-6 flex flex-col items-center text-center gap-3">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary text-2xl font-semibold">
              {profile.name.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-slate-900 text-lg">
                {profile.name}
              </p>
              {profile.company && (
                <p className="text-sm text-slate-400 mt-0.5">
                  {profile.company}
                </p>
              )}
            </div>
            <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
              {profile.company ? "Conta empresarial" : "Conta individual"}
            </span>
          </div>

          {/* Dados de contacto */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-6">
            <h2 className="text-sm font-semibold text-slate-700 mb-4">
              Dados de contacto
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-400">Email</dt>
                  <dd className="text-sm font-medium text-slate-800 truncate">
                    {profile.email}
                  </dd>
                </div>
              </div>
              {profile.phone && (
                <div className="flex items-start gap-3">
                  <Phone className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <dt className="text-xs text-slate-400">Telefone</dt>
                    <dd className="text-sm font-medium text-slate-800">
                      {profile.phone}
                    </dd>
                  </div>
                </div>
              )}
              {profile.company && (
                <div className="flex items-start gap-3">
                  <Building2 className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <dt className="text-xs text-slate-400">Empresa</dt>
                    <dd className="text-sm font-medium text-slate-800 truncate">
                      {profile.company}
                    </dd>
                  </div>
                </div>
              )}
              {profile.nuit && (
                <div className="flex items-start gap-3">
                  <User className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <dt className="text-xs text-slate-400">NUIT</dt>
                    <dd className="text-sm font-medium text-slate-800">
                      {profile.nuit}
                    </dd>
                  </div>
                </div>
              )}
              {profile.user?.name && (
                <div className="flex items-start gap-3">
                  <User className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <dt className="text-xs text-slate-400">Conta de acesso</dt>
                    <dd className="text-sm font-medium text-slate-800 truncate">
                      {profile.user.name}
                    </dd>
                  </div>
                </div>
              )}
            </dl>
          </div>

          {/* Terminar sessão — visível apenas no mobile (no desktop já está na sidebar) */}
          <button
            type="button"
            onClick={handleLogout}
            className="lg:hidden col-span-full flex items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 text-sm font-medium text-red-500 hover:bg-red-50 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Terminar sessão
          </button>
        </div>
      )}
    </div>
  );
}
