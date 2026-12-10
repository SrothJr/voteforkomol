import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import { staff } from "@/db/schema";
import { fail, json, readJson } from "@/lib/api";
import { requireStaff } from "@/features/auth/guard";
import { getStaff } from "@/features/auth/session";
import { MIN_PASSWORD_LENGTH, hashPassword, verifyPassword } from "@/features/auth/password";

/** Who am I? `{ staff: null }` (200, not 401 — keeps the browser console clean) → show the login screen. */
export async function GET(req: Request) {
  return json({ staff: await getStaff(getDb(), req) });
}

const ChangePassword = z.object({
  current: z.string().min(1).max(200),
  next: z.string().min(MIN_PASSWORD_LENGTH).max(200),
});

/** Change my own password (other sessions stay valid; the admin can force-logout via deactivate). */
export async function PATCH(req: Request) {
  const g = await requireStaff(req);
  if (g instanceof Response) return g;
  const parsed = ChangePassword.safeParse(await readJson(req));
  if (!parsed.success) return fail("weak_password", 400);
  const [me] = await g.db.select().from(staff).where(eq(staff.id, g.staff.id)).limit(1);
  if (!me || !(await verifyPassword(parsed.data.current, { hash: me.pwHash, salt: me.pwSalt, iter: me.pwIter }))) {
    return fail("bad_credentials", 401);
  }
  const h = await hashPassword(parsed.data.next);
  await g.db.update(staff).set({ pwHash: h.hash, pwSalt: h.salt, pwIter: h.iter }).where(eq(staff.id, me.id));
  return json({ ok: true });
}
