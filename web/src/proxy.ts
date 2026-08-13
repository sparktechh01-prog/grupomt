import { getSessionCookie } from "better-auth/cookies";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

// Gate leve, compatível com Edge: só confirma que o cookie de sessão existe
// (não valida a assinatura/expiração — isso continua a ser feito pela API em
// cada pedido via AuthGuard global do Better Auth). Suficiente para decidir
// entre mostrar o dashboard ou mandar para o login.
//
// O admin e o Portal do Cliente têm páginas de login/dashboard distintas —
// isPublicPath e o redireccionamento pós-login têm de respeitar qual dos
// dois está a ser visitado, ou o Portal fica inacessível (todo pedido sem
// sessão a /portal/* seria mandado para o /login do staff).
const PUBLIC_PATHS = ["/login", "/portal/login", "/forgot-password"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPortal = pathname.startsWith("/portal");
  const isPublicPath = PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  const sessionCookie = getSessionCookie(request);

  if (!sessionCookie && !isPublicPath) {
    const loginUrl = new URL(
      isPortal ? "/portal/login" : "/login",
      request.url,
    );
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (sessionCookie && isPublicPath) {
    const dashboardUrl = pathname.startsWith("/portal")
      ? "/portal/dashboard"
      : "/admin/dashboard";
    return NextResponse.redirect(new URL(dashboardUrl, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
