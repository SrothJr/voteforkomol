import { site } from "@/lib/site";
import { getDb } from "@/db/client";
import { supporterPosts } from "@/db/schema";
import { putImage } from "@/db/images";
import { bodyLimits, fail, json, sameOrigin, tooLarge } from "@/lib/api";
import { clientIp, hashIp, rateLimit } from "@/lib/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";
import { SupporterFields, SupporterPageQuery, listSupporterPosts } from "@/features/supporters/server";

/** Approved supporter posts (public wall): GET /api/supporter-posts?limit=10&cursor=<id> */
export async function GET(req: Request) {
  if (!site.kenoKomolEnabled) return fail("not_found", 404); // কেন কমল? paused (src/lib/site.ts)
  const q = SupporterPageQuery.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!q.success) return fail("invalid", 400);
  const page = await listSupporterPosts(getDb(), "approved", q.data);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- strip the status field from the public shape
  const posts = page.posts.map(({ status, ...p }) => p);
  return json({ posts, next: page.next }, { headers: { "Cache-Control": "public, max-age=60" } });
}

/**
 * New supporter post (no login). multipart: name, message, ward?, bari?, village?, profession?, photo?, consent,
 * cf-turnstile-response. Saved as "pending" — nothing is public until a moderator approves it.
 * Personal input is never logged.
 */
export async function POST(req: Request) {
  if (!site.kenoKomolEnabled) return fail("not_found", 404); // কেন কমল? paused (src/lib/site.ts)
  if (!sameOrigin(req)) return fail("bad_origin", 403);
  if (tooLarge(req, bodyLimits.supporterPost)) return fail("too_large", 413);
  const form = await req.formData().catch(() => null);
  if (!form) return fail("invalid", 400);
  const str = (k: string) => { const v = form.get(k); return typeof v === "string" ? v : undefined; };
  const parsed = SupporterFields.safeParse({
    name: str("name"), message: str("message"), ward: str("ward"), bari: str("bari"), village: str("village"), profession: str("profession"),
  });
  if (!parsed.success) return fail("invalid", 400);
  const photo = form.get("photo");
  const hasPhoto = photo instanceof File && photo.size > 0;
  if (hasPhoto && str("consent") !== "1") return fail("consent_required", 400);

  const ip = clientIp(req);
  if (!(await verifyTurnstile(str("cf-turnstile-response") ?? null, ip))) return fail("captcha", 400);

  const db = getDb();
  const ipHash = await hashIp(ip);
  // Generous: many phones in Bangladesh share one carrier IP (CGNAT). Turnstile + moderation do the rest.
  const rl = await rateLimit(db, "supporter-post", ipHash, 10, 3600);
  if (!rl.ok) return fail("rate_limited", 429, { "Retry-After": String(rl.retryAfter) });

  let photoId: string | null = null;
  if (hasPhoto) {
    const put = await putImage(db, new Uint8Array(await (photo as File).arrayBuffer()), "avatar", false);
    if (!put.ok) return fail(put.error, 400);
    photoId = put.id;
  }
  const [row] = await db.insert(supporterPosts)
    .values({ ...parsed.data, photoId, ipHash, status: "pending" })
    .returning({ id: supporterPosts.id, createdAt: supporterPosts.createdAt });
  return json(row, { status: 201 });
}
