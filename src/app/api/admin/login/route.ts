import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import { staff } from "@/db/schema";
import { fail, json, readJson, sameOrigin } from "@/lib/api";
import { clientIp, hashIp, rateLimit } from "@/lib/rate-limit";
import { PBKDF2_ITER, hashPassword, verifyPassword } from "@/features/auth/password";
import { createSession, sessionCookie } from "@/features/auth/session";

const Body = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(1).max(200),
});

// Used when the email is unknown, so a wrong email costs the same time as a wrong password.
const DUMMY = { hash: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=", salt: "AAAAAAAAAAAAAAAAAAAAAA==", iter: PBKDF2_ITER };

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("bad_origin", 403);
  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success) return fail("invalid", 400);
  const { email, password } = parsed.data;
  const db = getDb();

  // 10 tries per IP and 5 per account per 15 minutes.
  const ip = await hashIp(clientIp(req));
  for (const [name, subject, limit] of [["login-ip", ip, 10], ["login-email", email, 5]] as const) {
    const rl = await rateLimit(db, name, subject, limit, 900);
    if (!rl.ok) return fail("rate_limited", 429, { "Retry-After": String(rl.retryAfter) });
  }

  const [user] = await db.select().from(staff).where(and(eq(staff.email, email), eq(staff.active, true))).limit(1);
  const ok = await verifyPassword(password, user ? { hash: user.pwHash, salt: user.pwSalt, iter: user.pwIter } : DUMMY);
  if (!user || !ok) return fail("bad_credentials", 401);

  if (user.pwIter < PBKDF2_ITER) {
    const h = await hashPassword(password);
    await db.update(staff).set({ pwHash: h.hash, pwSalt: h.salt, pwIter: h.iter }).where(eq(staff.id, user.id));
  }
  const token = await createSession(db, user.id);
  return json(
    { staff: { id: user.id, email: user.email, name: user.name, role: user.role } },
    { headers: { "Set-Cookie": sessionCookie(token) } },
  );
}
