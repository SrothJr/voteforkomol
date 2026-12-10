// Client-side fetch helper for /api/admin. Returns an error code (never throws) so screens can show translated text.

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<ApiResult<T>> {
  const form = init.body instanceof FormData; // multipart (photo uploads): let the browser set the boundary
  try {
    const res = await fetch(path, {
      method: init.method ?? "GET",
      headers: init.body !== undefined && !form ? { "Content-Type": "application/json" } : undefined,
      body: init.body === undefined ? undefined : form ? (init.body as FormData) : JSON.stringify(init.body),
      credentials: "same-origin",
      cache: "no-store",
    });
    const data: unknown = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, data: data as T };
    const error = (data as { error?: unknown } | null)?.error;
    return { ok: false, status: res.status, error: typeof error === "string" ? error : "generic" };
  } catch {
    return { ok: false, status: 0, error: "network" };
  }
}

export type StaffUser = { id: number; email: string; name: string; role: "admin" | "mod" };
export type StaffMember = StaffUser & { active: boolean; createdAt: number };
