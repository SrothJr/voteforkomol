import { getDb } from "@/db/client";
import { fail, json, readJson, sameOrigin } from "@/lib/api";
import { clientIp, hashIp, rateLimit } from "@/lib/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";
import { SearchInput, searchVoters } from "@/features/voter-slip/server";
import { site } from "@/lib/site";

/**
 * Voter search: POST {name, father?, gender?, mother?, ward?, year?, bari?, token} → up to 5 voters (SearchResponse).
 * Guards: same origin, Turnstile on every search (stops scripted walking of the list), per-IP limit,
 * a name required, at most 5 results, no listing endpoint. The typed names are never logged or stored.
 */
export async function POST(req: Request) {
  if (!site.voterSlipOpen) return fail("closed", 503);
  if (!sameOrigin(req)) return fail("bad_origin", 403);
  const body = (await readJson(req)) as Record<string, unknown> | null;
  const parsed = SearchInput.safeParse(body ?? {});
  if (!parsed.success) return fail("invalid", 400);

  const ip = clientIp(req);
  const token = typeof body?.token === "string" ? body.token : null;
  if (!(await verifyTurnstile(token, ip))) return fail("captcha", 400);

  const db = getDb();
  // Generous for shared carrier IPs (CGNAT), tight enough to stop walking the list by hand-solved tokens.
  const rl = await rateLimit(db, "voter-search", await hashIp(ip), 40, 600);
  if (!rl.ok) return fail("rate_limited", 429, { "Retry-After": String(rl.retryAfter) });

  const out = await searchVoters(db, parsed.data);
  if (!out.ok) return fail(out.error, 400);
  return json({ results: out.results, more: out.more, excluded: out.excluded });
}
