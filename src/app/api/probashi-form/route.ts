import { getDb } from "@/db/client";
import { putImage } from "@/db/images";
import { probashiSignatures } from "@/db/schema";
import { SignatureFields, SignatureQuery, listSignatures, signatureTotals } from "@/features/probashi/server";
import { bodyLimits, fail, json, sameOrigin, tooLarge } from "@/lib/api";
import { clientIp, hashIp, rateLimit } from "@/lib/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";

/** Approved signatures, newest first: GET /api/probashi-form?cursor=<id> → { items, next, total, countries } */
export async function GET(req: Request) {
  const q = SignatureQuery.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!q.success) return fail("invalid", 400);
  const db = getDb();
  const [page, totals] = await Promise.all([listSignatures(db, "approved", { ...q.data, limit: 12 }), signatureTotals(db, "approved")]);
  return json({ ...page, ...totals }, { headers: { "Cache-Control": "public, max-age=60" } });
}

/**
 * New signature (no login). multipart: name, country, ward, bari, message (20–30 words), photo, consent,
 * cf-turnstile-response. Saved as "pending" — public only after staff approve it. Personal input is never logged.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("bad_origin", 403);
  if (tooLarge(req, bodyLimits.probashi)) return fail("too_large", 413);
  const form = await req.formData().catch(() => null);
  if (!form) return fail("invalid", 400);
  const str = (k: string) => { const v = form.get(k); return typeof v === "string" ? v : undefined; };
  const parsed = SignatureFields.safeParse({
    name: str("name"), country: str("country"), ward: str("ward"), bari: str("bari"), message: str("message"),
  });
  const photo = form.get("photo");
  if (!parsed.success || !(photo instanceof File) || !photo.size) return fail("invalid", 400);
  if (str("consent") !== "1") return fail("consent", 400);

  const ip = clientIp(req);
  if (!(await verifyTurnstile(str("cf-turnstile-response") ?? null, ip))) return fail("captcha", 400);
  const db = getDb();
  const ipHash = await hashIp(ip);
  // Generous: people abroad often share one flat's or one carrier's IP. Turnstile + approval do the rest.
  const rl = await rateLimit(db, "probashi", ipHash, 20, 3600);
  if (!rl.ok) return fail("rate_limited", 429, { "Retry-After": String(rl.retryAfter) });

  const put = await putImage(db, new Uint8Array(await photo.arrayBuffer()), "avatar", false);
  if (!put.ok) return fail(put.error, 400);
  const [row] = await db.insert(probashiSignatures).values({ ...parsed.data, photoId: put.id, ipHash })
    .returning({ id: probashiSignatures.id });
  return json(row, { status: 201 });
}
