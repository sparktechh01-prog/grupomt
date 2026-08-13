"use client";

import { createAuthClient } from "better-auth/react";

// Fala com o Better Auth através do rewrite same-origin de next.config.ts
// (/api/* -> NEXT_PUBLIC_API_ORIGIN), nunca directamente com a API. Sem
// baseURL o client usa "/api/auth" relativo, o que faz o Set-Cookie da
// sessão ficar scoped ao próprio domínio do web — necessário porque em
// produção web (Vercel) e api (sparktechh.com) são domínios distintos e um
// cookie definido directamente pela API nunca seria visto pelo proxy.ts.
export const authClient = createAuthClient({
  fetchOptions: {
    credentials: "include",
  },
});

export const { signIn, signOut, useSession } = authClient;
