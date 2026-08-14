// Same-origin: os pedidos passam pelo rewrite de next.config.ts
// (/api/* -> NEXT_PUBLIC_API_ORIGIN) para o Set-Cookie da sessão ficar
// scoped ao domínio do web (ver auth-client.ts).
const API_ORIGIN = "";

export class ApiError extends Error {
  status: number;
  /** Código de erro estável do backend (plano de implementação §3.6). */
  code?: string;
  details?: Record<string, unknown>;
  constructor(
    status: number,
    message: string,
    code?: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Envelope de paginação partilhado por toda a API (§3.6). */
export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

// Traduz mensagens técnicas (tipicamente vindas de bibliotecas de baixo
// nível como o multer, que o backend deixa passar sem tratar) para texto
// compreensível pelo utilizador final.
function friendlyMessage(message: string): string {
  if (/unexpected field/i.test(message)) {
    return "Erro ao enviar o ficheiro. Tente novamente ou contacte o suporte.";
  }
  if (/file too large|payload too large/i.test(message)) {
    return "O ficheiro é demasiado grande.";
  }
  if (/^Erro \d+$/.test(message)) {
    return "Ocorreu um erro inesperado. Tente novamente.";
  }
  return message;
}

export type Query = Record<
  string,
  string | number | boolean | undefined | null
>;

function buildQuery(query?: Query): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

async function request<T>(
  path: string,
  options: RequestInit & { query?: Query } = {},
): Promise<T> {
  const { query, ...init } = options;
  const res = await fetch(`${API_ORIGIN}${path}${buildQuery(query)}`, {
    ...init,
    credentials: "include",
    headers: {
      // Não definir Content-Type para FormData — o browser tem de gerar o
      // boundary do multipart sozinho.
      ...(typeof init.body === "string"
        ? { "Content-Type": "application/json" }
        : {}),
      ...init.headers,
    },
  });

  // Não redireccionar se já estamos numa página pública de autenticação —
  // um 401 aqui (ex: cookie de sessão antiga/corrompida ainda presente no
  // browser, que faz a verificação de sessão no backend falhar mesmo em
  // rotas @Public()) não deve arrancar o utilizador do formulário em que está.
  // O admin e o Portal do Cliente têm rotas de login/troca de password
  // distintas — o redireccionamento tem de respeitar em qual dos dois o
  // utilizador está, ou um cliente acaba arrastado para o login do staff.
  const isPortal =
    typeof window !== "undefined" &&
    window.location.pathname.startsWith("/portal");
  const loginPath = isPortal ? "/portal/login" : "/login";
  const changePasswordPath = isPortal
    ? "/portal/change-password"
    : "/change-password";
  const PUBLIC_AUTH_PATHS = ["/login", "/forgot-password", "/portal/login"];

  if (
    res.status === 401 &&
    typeof window !== "undefined" &&
    !PUBLIC_AUTH_PATHS.includes(window.location.pathname)
  ) {
    window.location.href = `${loginPath}?redirect=${encodeURIComponent(window.location.pathname)}`;
    throw new ApiError(401, "Sessão expirada.");
  }

  // 423 Locked = MustChangePasswordInterceptor no backend: a conta ainda usa
  // uma palavra-passe temporária e todas as rotas excepto a própria troca de
  // password estão bloqueadas até o utilizador definir uma nova.
  if (
    res.status === 423 &&
    typeof window !== "undefined" &&
    window.location.pathname !== changePasswordPath
  ) {
    window.location.href = changePasswordPath;
    throw new ApiError(423, "É necessário definir uma nova palavra-passe.");
  }

  if (!res.ok) {
    let message = `Erro ${res.status}`;
    let code: string | undefined;
    let details: Record<string, unknown> | undefined;
    try {
      const body = await res.json();
      message = body.message ?? message;
      if (Array.isArray(message)) message = message.join(", ");
      code = body.code;
      details = body.details;
    } catch {
      // resposta sem corpo JSON
    }
    throw new ApiError(res.status, friendlyMessage(message), code, details);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

export const api = {
  get: <T>(path: string, query?: Query) =>
    request<T>(path, { method: "GET", query }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "PUT",
      body: body ? JSON.stringify(body) : undefined,
    }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  postForm: <T>(path: string, form: FormData) =>
    request<T>(path, { method: "POST", body: form }),
};
