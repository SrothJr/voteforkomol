import { getDb } from "@/db/client";
import { HeartBody, setHeart } from "@/features/hearts/server";
import { fail, json, readJson, sameOrigin } from "@/lib/api";
import { clientIp, hashIp, rateLimit } from "@/lib/rate-limit";
import { site } from "@/lib/site";

/** Give / take back a heart: POST /api/hearts { kind, id, device, on } → { hearts } */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("bad_origin", 403);
  const parsed = HeartBody.safeParse(await readJson(req));
  if (!parsed.success) return fail("invalid", 400);
  if (parsed.data.kind === "supporter" && !site.kenoKomolEnabled) return fail("not_found", 404); // কেন কমল? paused

  const db = getDb();
  // Only stops scripts: many phones share one carrier IP (CGNAT), so this is far above what a few people do.
  const rl = await rateLimit(db, "heart", await hashIp(clientIp(req)), 100, 600);
  if (!rl.ok) return fail("rate_limited", 429, { "Retry-After": String(rl.retryAfter) });

  const hearts = await setHeart(db, parsed.data);
  return hearts === null ? fail("not_found", 404) : json({ hearts });
}
