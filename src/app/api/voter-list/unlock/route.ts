import { getDb } from "@/db/client";
import { accessCookie, passwordMatches, unlockAllowed } from "@/features/voter-list/access";
import { countEvent } from "@/features/stats/server";
import { fail, json, readJson, sameOrigin } from "@/lib/api";

/** POST {password} → sets the voter list cookie. 10 tries per IP per 10 minutes (the password is short). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("bad_origin", 403);
  const body = (await readJson(req)) as { password?: unknown } | null;
  const password = typeof body?.password === "string" ? body.password.slice(0, 100) : "";
  if (!password) return fail("invalid", 400);
  const db = getDb();
  const rl = await unlockAllowed(req, db);
  if (!rl.ok) return fail("rate_limited", 429, { "Retry-After": String(rl.retryAfter) });
  if (!(await passwordMatches(password))) return fail("wrong_password", 403);
  await countEvent(db, "voters_unlock");
  return json({ ok: true }, { headers: { "Set-Cookie": await accessCookie() } });
}
