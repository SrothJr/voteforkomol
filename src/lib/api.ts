import "server-only";

// Tiny helpers for JSON route handlers. Errors are short codes; the client maps them to Bangla/English text.

const noStore = { "Cache-Control": "no-store" };

export function json(data: unknown, init: { status?: number; headers?: Record<string, string> } = {}) {
  return Response.json(data, { status: init.status ?? 200, headers: { ...noStore, ...init.headers } });
}

export function fail(error: string, status: number, headers?: Record<string, string>) {
  return json({ error }, { status, headers });
}

/** CSRF guard for state-changing requests: the browser's Origin must be this site. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  return !!origin && origin === new URL(req.url).origin;
}

export async function readJson(req: Request): Promise<unknown> {
  try { return await req.json(); } catch { return null; }
}
