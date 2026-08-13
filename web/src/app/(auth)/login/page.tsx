"use client";

import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { authClient } from "@/lib/auth-client";

interface LoginPageProps {
  onLoginSuccess?: (email: string, mustChangePassword: boolean) => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Preencha o email e a palavra-passe.");
      return;
    }

    setIsLoading(true);
    const { data, error: signInError } = await authClient.signIn.email({
      email,
      password,
    });

    if (signInError) {
      setIsLoading(false);
      setError(signInError.message ?? "Credenciais inválidas.");
      return;
    }

    const role = (data?.user as { role?: string } | undefined)?.role;
    if (role === "CLIENT") {
      await authClient.signOut();
      setIsLoading(false);
      setError(
        "Esta conta pertence ao Portal do Cliente. Utilize o login do portal.",
      );
      return;
    }

    setIsLoading(false);
    const mustChangePassword = Boolean(
      (data?.user as { mustChangePassword?: boolean } | undefined)
        ?.mustChangePassword,
    );
    onLoginSuccess?.(email, mustChangePassword);
  }

  return (
    <AuthLayout>
      <div>
        <div className="flex justify-center mb-6">
          <Image
            src="/grupomt_logo.png"
            alt="Grupo M&T"
            width={180}
            height={48}
            style={{ width: "180px", height: "auto" }}
            priority
          />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 text-center">
          Bem-vindo de volta
        </h1>
        <p className="mt-2 text-slate-600 text-center pb-10">
          Inicie sessão para aceder à plataforma
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-medium text-slate-700">
            Email
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="email"
              type="email"
              placeholder="seu.email@empresa.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-12 pl-10 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              required
              autoComplete="email"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="password"
            className="text-sm font-medium text-slate-700"
          >
            Palavra-passe
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-12 pl-10 pr-10 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 transition-colors"
              aria-label={
                showPassword ? "Ocultar palavra-passe" : "Mostrar palavra-passe"
              }
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          <div className="text-right">
            <Link
              href="/forgot-password"
              className="text-sm text-primary hover:underline"
            >
              Esqueci-me da senha
            </Link>
          </div>
        </div>

        {error && (
          <div
            className="rounded-lg bg-primary/10 px-4 py-3 text-sm text-primary"
            role="alert"
          >
            {error}{" "}
            {error.includes("Portal do Cliente") && (
              <Link href="/portal/login" className="font-medium underline">
                Ir para o portal
              </Link>
            )}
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
          Entrar
        </button>
      </form>
    </AuthLayout>
  );
}

function LoginRouteInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <LoginPage
      onLoginSuccess={(_email, mustChangePassword) => {
        if (mustChangePassword) {
          router.push("/change-password");
          router.refresh();
          return;
        }
        const redirect = searchParams.get("redirect");
        const destination = redirect?.startsWith("/")
          ? redirect
          : "/admin/dashboard";
        router.push(destination);
        router.refresh();
      }}
    />
  );
}

export default function LoginRoute() {
  return (
    <Suspense fallback={null}>
      <LoginRouteInner />
    </Suspense>
  );
}
