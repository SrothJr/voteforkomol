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

/**
 * Reject an upload before reading it into memory (10 ms CPU / 128 MB on the free plan).
 * Browsers always send Content-Length for fetch(FormData/JSON); a missing one is refused too.
 */
export function tooLarge(req: Request, maxBytes: number): boolean {
  const len = Number(req.headers.get("content-length") ?? NaN);
  return !Number.isFinite(len) || len > maxBytes;
}

/** Body limits per endpoint kind (photo caps in src/db/images.ts + text + multipart overhead). */
export const bodyLimits = { json: 16_000, supporterPost: 340_000, probashi: 340_000, komolPost: 760_000 } as const;

export async function readJson(req: Request): Promise<unknown> {
  if (tooLarge(req, bodyLimits.json)) return null;
  try { return await req.json(); } catch { return null; }
}
