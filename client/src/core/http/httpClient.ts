import { env } from "../../config/env";
import { authStore } from "./authStore";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export async function http<T>(
  path: string,
  opts: { method?: HttpMethod; body?: unknown; auth?: boolean } = {},
): Promise<T> {
  const method = opts.method ?? "GET";
  const headers: Record<string, string> = {
    "content-type": "application/json",
  };

  if (opts.auth !== false) {
    const session = authStore.get();
    if (session?.token) {
      headers.authorization = `Bearer ${session.token}`;
    }
  }

  const res = await fetch(`${env.API_BASE_URL}${path}`, {
    method,
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}
