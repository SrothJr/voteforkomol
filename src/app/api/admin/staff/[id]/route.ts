import { eq } from "drizzle-orm";
import { z } from "zod";
import { staff } from "@/db/schema";
import { fail, json, readJson } from "@/lib/api";
import { requireStaff } from "@/features/auth/guard";
import { generatePassword, hashPassword } from "@/features/auth/password";
import { deleteAllSessions } from "@/features/auth/session";

const Action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("reset_password") }),
  z.object({ action: z.literal("deactivate") }),
  z.object({ action: z.literal("activate") }),
  z.object({ action: z.literal("set_role"), role: z.enum(["admin", "mod"]) }),
]);

/** Admin manages another member: reset password (logs them out), (de)activate, change role. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/staff/[id]">) {
  const g = await requireStaff(req, "admin");
  if (g instanceof Response) return g;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return fail("invalid", 400);
  if (id === g.staff.id) return fail("not_self", 400); // can't lock yourself out
  const parsed = Action.safeParse(await readJson(req));
  if (!parsed.success) return fail("invalid", 400);
  const [member] = await g.db.select({ id: staff.id }).from(staff).where(eq(staff.id, id)).limit(1);
  if (!member) return fail("not_found", 404);

  const a = parsed.data;
  if (a.action === "reset_password") {
    const password = generatePassword();
    const h = await hashPassword(password);
    await g.db.update(staff).set({ pwHash: h.hash, pwSalt: h.salt, pwIter: h.iter }).where(eq(staff.id, id));
    await deleteAllSessions(g.db, id);
    return json({ password });
  }
  if (a.action === "deactivate") {
    await g.db.update(staff).set({ active: false }).where(eq(staff.id, id));
    await deleteAllSessions(g.db, id);
  } else if (a.action === "activate") {
    await g.db.update(staff).set({ active: true }).where(eq(staff.id, id));
  } else {
    await g.db.update(staff).set({ role: a.role }).where(eq(staff.id, id));
  }
  return json({ ok: true });
}
