"use client";

import { ArrowLeft, Mail, MailCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { ApiError } from "@/lib/api";
import { forgotPassword } from "@/lib/users-api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!email) {
      setError("Indique o seu email.");
      return;
    }

    setIsLoading(true);
    try {
      await forgotPassword(email);
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível processar o pedido.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  if (submitted) {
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
            <MailCheck className="h-5 w-5 text-primary" />
          </div>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-center">
          Verifique o seu email
        </h1>
        <p className="mt-2 text-slate-600 text-center pb-8">
          Se o email <strong>{email}</strong> existir na nossa plataforma,
          receberá em breve uma palavra-passe temporária para iniciar sessão e
          definir uma nova.
        </p>

        <Link
          href="/login"
          className="flex items-center justify-center gap-2 w-full h-12 text-base font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar ao início de sessão
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="flex justify-center mb-6">
        <Image
          src="/greenbush.png"
          alt="Greenbush"
          width={180}
          height={48}
          style={{ height: "auto" }}
          priority
        />
      </div>

      <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-center">
        Esqueceu-se da palavra-passe?
      </h1>
      <p className="mt-2 text-slate-600 text-center pb-8">
        Indique o seu email e enviaremos uma palavra-passe temporária para
        aceder à plataforma.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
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
          Enviar palavra-passe temporária
        </button>

        <Link
          href="/login"
          className="flex items-center justify-center gap-2 text-sm text-slate-600 hover:text-primary transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar ao início de sessão
        </Link>
      </form>
    </AuthLayout>
  );
}
