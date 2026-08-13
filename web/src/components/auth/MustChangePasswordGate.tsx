"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { authClient } from "@/lib/auth-client";

/**
 * Rede de segurança client-side: se a sessão actual ainda tiver
 * `mustChangePassword`, redirecciona para /change-password antes de deixar
 * o utilizador ver o dashboard. O login já redirecciona directamente após o
 * signIn, mas isto cobre casos como sessão restaurada de uma aba antiga ou
 * navegação directa por URL.
 */
export function MustChangePasswordGate() {
  const router = useRouter();
  const { data: session, isPending, isRefetching } = authClient.useSession();

  useEffect(() => {
    // Não decidir com base em dados a meio de um refetch — evita
    // redireccionar de volta com o valor antigo de mustChangePassword
    // enquanto a sessão fresca ainda está a chegar (ex: logo após
    // /change-password concluir com sucesso).
    if (isPending || isRefetching) return;
    const mustChange = (
      session?.user as { mustChangePassword?: boolean } | undefined
    )?.mustChangePassword;
    if (mustChange) {
      router.replace("/change-password");
    }
  }, [session, isPending, isRefetching, router]);

  return null;
}
