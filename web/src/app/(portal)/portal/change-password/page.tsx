"use client";

import { Eye, EyeOff, KeyRound, Lock } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { ApiError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { changeMyPassword } from "@/lib/users-api";

export default function PortalChangePasswordPage() {
  const router = useRouter();
  const { data: session, refetch: refetchSession } = authClient.useSession();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Preencha todos os campos.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("A nova palavra-passe e a confirmação não coincidem.");
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setError(
        "A nova palavra-passe deve ter pelo menos 8 caracteres, incluindo maiúscula, minúscula e número.",
      );
      return;
    }

    setIsLoading(true);
    try {
      await changeMyPassword({ currentPassword, newPassword });
      await refetchSession();
      router.push("/portal/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível actualizar a palavra-passe.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthLayout>
      <div className="flex justify-center mb-6">
        <Image
          src="/greenbush.svg"
          alt="Greenbush"
          width={180}
          height={48}
          style={{ height: "auto" }}
          priority
        />
      </div>

      <div className="flex justify-center mb-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <KeyRound className="h-5 w-5 text-primary" />
        </div>
      </div>

      <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-center">
        Defina a sua nova palavra-passe
      </h1>
      <p className="mt-2 text-slate-600 text-center pb-8">
        {session?.user?.name ? `Olá, ${session.user.name}. ` : ""}
        Por motivos de segurança, tem de escolher uma palavra-passe pessoal
        antes de continuar.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <label
            htmlFor="currentPassword"
            className="text-sm font-medium text-slate-700"
          >
            Palavra-passe temporária
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="currentPassword"
              type={showPasswords ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full h-12 pl-10 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              required
              autoComplete="current-password"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="newPassword"
            className="text-sm font-medium text-slate-700"
          >
            Nova palavra-passe
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="newPassword"
              type={showPasswords ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-12 pl-10 pr-10 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              required
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowPasswords((v) => !v)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 transition-colors"
              aria-label={
                showPasswords
                  ? "Ocultar palavras-passe"
                  : "Mostrar palavras-passe"
              }
            >
              {showPasswords ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Mínimo 8 caracteres, com maiúscula, minúscula e número.
          </p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="confirmPassword"
            className="text-sm font-medium text-slate-700"
          >
            Confirmar nova palavra-passe
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="confirmPassword"
              type={showPasswords ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-12 pl-10 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              required
              autoComplete="new-password"
            />
          </div>
        </div>

        {error && (
          <div
            className="rounded-lg bg-primary/10 px-4 py-3 text-sm text-primary"
            role="alert"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full h-12 text-base font-medium rounded-lg bg-primary text-white hover:bg-primary/90 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
        >
          {isLoading && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          )}
          Definir palavra-passe e continuar
        </button>
      </form>
    </AuthLayout>
  );
}
