import "server-only";
import { getDb, getEnv, type Db } from "@/db/client";
import { getStaff } from "@/features/auth/session";
import { fail } from "@/lib/api";
import { randomId, toBase64Url } from "@/lib/crypto";
import { clientIp, hashIp, rateLimit } from "@/lib/rate-limit";

// Voter list dashboard access: one shared password (secret VOTER_LIST_PASSWORD) for campaign agents.
// A correct password gives an HttpOnly cookie "id.expiry.signature", signed with a key made from the password
// and IP_SALT — so changing the password logs every phone out. No D1 row per session.
// Logged-in staff (admin/mod) get in without the password.

const COOKIE = "__Host-vfk_voters";
const DAYS = 30;
const enc = new TextEncoder();

async function hmac(data: string): Promise<string> {
  const env = getEnv();
  if (!env.VOTER_LIST_PASSWORD || !env.IP_SALT) throw new Error("VOTER_LIST_PASSWORD / IP_SALT not set");
  const key = await crypto.subtle.importKey("raw", enc.encode(`voter-list:${env.IP_SALT}:${env.VOTER_LIST_PASSWORD}`),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toBase64Url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data))));
}

/** Same-length comparison that does not stop at the first different character. */
function equal(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function passwordMatches(typed: string): Promise<boolean> {
  const real = getEnv().VOTER_LIST_PASSWORD;
  if (!real) return false;
  // compare signatures, not the raw strings: equal length, no early exit
  return equal(await hmac(`pw:${typed.trim()}`), await hmac(`pw:${real}`));
}

export async function accessCookie(): Promise<string> {
  const payload = `${randomId(12)}.${Math.floor(Date.now() / 1000) + DAYS * 86400}`;
  return `${COOKIE}=${payload}.${await hmac(payload)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DAYS * 86400}`;
}
export const clearAccessCookie = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

/** The cookie's random id if it is valid and not expired. */
async function cookieId(req: Request): Promise<string | null> {
  const raw = req.headers.get("cookie")?.split(";").map((p) => p.trim()).find((p) => p.startsWith(`${COOKIE}=`));
  const [id, exp, sig] = (raw?.slice(COOKIE.length + 1) ?? "").split(".");
  if (!id || !exp || !sig || Number(exp) < Date.now() / 1000) return null;
  return equal(sig, await hmac(`${id}.${exp}`)) ? id : null;
}

/** Pages of data per phone (or staff member) per hour: ~8,000 cards, far above real use, stops copying the whole list. */
const PAGES_PER_HOUR = 400;

/**
 * Top of every /api/voter-list data handler:
 *   const g = await requireVoterAccess(req); if (g instanceof Response) return g;
 * 401 "locked" without the password cookie or a staff session; 429 when the hourly page limit is reached.
 */
export async function requireVoterAccess(req: Request, opts: { count?: boolean } = {}): Promise<{ db: Db } | Response> {
  const db = getDb();
  let who = await cookieId(req);
  if (!who) {
    const staff = await getStaff(db, req);
    if (!staff) return fail("locked", 401);
    who = `staff${staff.id}`;
  }
  if (opts.count !== false) {
    const rl = await rateLimit(db, "voter-list", who, PAGES_PER_HOUR, 3600);
    if (!rl.ok) return fail("rate_limited", 429, { "Retry-After": String(rl.retryAfter) });
  }
  return { db };
}

/** Wrong-password guard: 10 tries per IP per 10 minutes. */
export async function unlockAllowed(req: Request, db: Db) {
  return rateLimit(db, "voter-unlock", await hashIp(clientIp(req)), 10, 600);
}
