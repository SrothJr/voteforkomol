import { z } from "zod";
import { getDb } from "@/db/client";
import { statEvents } from "@/features/stats/events";
import { countEvent } from "@/features/stats/server";
import { fail, json, readJson, sameOrigin } from "@/lib/api";
import { clientIp, hashIp, rateLimit } from "@/lib/rate-limit";

const Body = z.object({ event: z.enum(statEvents) });

/** Anonymous usage counter: POST /api/stats { event } → 204. Stores only a per-day total. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("bad_origin", 403);
  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success) return fail("invalid", 400);
  const db = getDb();
  // Stops scripts from inflating the numbers; generous because many phones share one carrier IP.
  const rl = await rateLimit(db, "stats", await hashIp(clientIp(req)), 60, 600);
  if (!rl.ok) return fail("rate_limited", 429);
  await countEvent(db, parsed.data.event);
  return json({ ok: true });
}
