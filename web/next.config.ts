import type { NextConfig } from "next";

// Em produção, web (Vercel) e api (sparktechh.com) vivem em domínios
// completamente distintos — um cookie de sessão definido pela API nunca é
// visto pelo middleware do Next (proxy.ts), que só lê cookies anexados a
// pedidos feitos ao próprio domínio do web. A correção é fazer o Next
// reencaminhar /api/* para a API real: do ponto de vista do browser, tudo
// passa a ser same-origin (vercel.app), o Set-Cookie da resposta fica
// scoped a esse domínio, e o middleware passa a conseguir lê-lo.
// Mesma origem da API para /api/* e /uploads/* — login, dados e ficheiros.
// Em dev, localhost:3000 é o default da API (ver api/.env.example).
const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:3000";

const nextConfig: NextConfig = {
  // Minimal self-contained server bundle for the production Docker image
  // (web/Dockerfile). Vercel's own build pipeline ignores this and is
  // unaffected if that remains the deployment target for this app.
  output: "standalone",
  // Permite aceder ao dev server (HMR incluído) a partir de outros
  // dispositivos na rede local (ex: telemóvel a testar via IP).
  allowedDevOrigins: ["192.168.1.186"],
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${API_ORIGIN}/api/:path*` },
      {
        source: "/uploads/:path*",
        destination: `${API_ORIGIN}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
