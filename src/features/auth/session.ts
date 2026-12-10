import "server-only";
import { and, eq, gt, lt } from "drizzle-orm";
import type { Db } from "@/db/client";
import { sessions, staff } from "@/db/schema";
import { randomId, sha256Hex } from "@/lib/crypto";

// Staff sessions: random token in an HttpOnly cookie; only its SHA-256 is stored in D1.
// __Host- prefix = Secure, Path=/, no Domain (browsers treat http://localhost as secure, so dev works too).
const COOKIE = "__Host-vfk_staff";
const SESSION_DAYS = 30;

export type StaffUser = { id: number; email: string; name: string; role: "admin" | "mod" };

const now = () => Math.floor(Date.now() / 1000);

function readToken(req: Request): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === COOKIE) return v.join("=") || null;
  }
  return null;
}

export async function createSession(db: Db, staffId: number): Promise<string> {
  const token = randomId(32);
  await db.delete(sessions).where(and(eq(sessions.staffId, staffId), lt(sessions.expiresAt, now())));
  await db.insert(sessions).values({ tokenHash: await sha256Hex(token), staffId, expiresAt: now() + SESSION_DAYS * 86400 });
  return token;
}

export function sessionCookie(token: string): string {
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`;
}
export function clearSessionCookie(): string {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

/**
 * The single place that decides who the staff member is.
 * Later (custom domain + Cloudflare Access): read the verified email from `Cf-Access-Jwt-Assertion`
 * and look it up in `staff` instead — callers don't change.
 */
export async function getStaff(db: Db, req: Request): Promise<StaffUser | null> {
  const token = readToken(req);
  if (!token) return null;
  const [row] = await db
    .select({ id: staff.id, email: staff.email, name: staff.name, role: staff.role })
    .from(sessions)
    .innerJoin(staff, eq(staff.id, sessions.staffId))
    .where(and(eq(sessions.tokenHash, await sha256Hex(token)), gt(sessions.expiresAt, now()), eq(staff.active, true)))
    .limit(1);
  return row ?? null;
}

export async function deleteSession(db: Db, req: Request) {
  const token = readToken(req);
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, await sha256Hex(token)));
}

export async function deleteAllSessions(db: Db, staffId: number) {
  await db.delete(sessions).where(eq(sessions.staffId, staffId));
}
