import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { staff } from "@/db/schema";
import { fail, json, readJson } from "@/lib/api";
import { requireStaff } from "@/features/auth/guard";
import { generatePassword, hashPassword } from "@/features/auth/password";

const publicCols = { id: staff.id, email: staff.email, name: staff.name, role: staff.role, active: staff.active, createdAt: staff.createdAt };

/** Team list (admin only). */
export async function GET(req: Request) {
  const g = await requireStaff(req, "admin");
  if (g instanceof Response) return g;
  return json({ staff: await g.db.select(publicCols).from(staff).orderBy(asc(staff.id)) });
}

const NewMember = z.object({
  name: z.string().trim().min(1).max(60),
  email: z.string().trim().toLowerCase().email().max(120),
  role: z.enum(["admin", "mod"]).default("mod"),
});

/** Add a team member. The generated password is returned ONCE for the admin to pass on. */
export async function POST(req: Request) {
  const g = await requireStaff(req, "admin");
  if (g instanceof Response) return g;
  const parsed = NewMember.safeParse(await readJson(req));
  if (!parsed.success) return fail("invalid", 400);
  const [exists] = await g.db.select({ id: staff.id }).from(staff).where(eq(staff.email, parsed.data.email)).limit(1);
  if (exists) return fail("email_taken", 409);
  const password = generatePassword();
  const h = await hashPassword(password);
  const [row] = await g.db.insert(staff)
    .values({ ...parsed.data, pwHash: h.hash, pwSalt: h.salt, pwIter: h.iter })
    .returning(publicCols);
  return json({ staff: row, password }, { status: 201 });
}
