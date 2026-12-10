import "server-only";
import { lt, sql } from "drizzle-orm";
import { getEnv, type Db } from "@/db/client";
import { rateLimits } from "@/db/schema";
import { sha256Hex } from "./crypto";

// Fixed-window rate limiter in plain SQLite (portable; no Cloudflare-only binding).
// One upsert per check = 1 D1 write; the free plan allows 100k writes/day.

export type RateLimitResult = { ok: boolean; remaining: number; retryAfter: number };

export async function rateLimit(
  db: Db, name: string, subject: string, limit: number, windowSec: number,
): Promise<RateLimitResult> {
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - (now % windowSec);
  const expiresAt = windowStart + windowSec;
  const key = `${name}:${subject}:${windowStart}`;
  const [row] = await db.insert(rateLimits)
    .values({ key, count: 1, expiresAt })
    .onConflictDoUpdate({ target: rateLimits.key, set: { count: sql`${rateLimits.count} + 1` } })
    .returning({ count: rateLimits.count });
  // Occasionally sweep expired windows so the table stays tiny.
  if (Math.random() < 0.02) await db.delete(rateLimits).where(lt(rateLimits.expiresAt, now));
  const count = row?.count ?? 1;
  return { ok: count <= limit, remaining: Math.max(0, limit - count), retryAfter: expiresAt - now };
}

/** Visitor IP from Cloudflare; "local" in dev. Never store it raw — use hashIp(). */
export function clientIp(req: Request): string {
  return req.headers.get("cf-connecting-ip") ?? "local";
}

/** Salted SHA-256 of the IP (salt = secret IP_SALT), shortened. Lets us rate-limit and spot abuse without keeping IPs. */
export async function hashIp(ip: string): Promise<string> {
  const salt = getEnv().IP_SALT;
  if (!salt) throw new Error("IP_SALT secret is not set");
  return (await sha256Hex(`${salt}:${ip}`)).slice(0, 32);
}
