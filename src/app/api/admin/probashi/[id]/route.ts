import { eq } from "drizzle-orm";
import { deleteImage, setImagePublic } from "@/db/images";
import { probashiSignatures as sig } from "@/db/schema";
import { requireStaff } from "@/features/auth/guard";
import { fail, json } from "@/lib/api";

type Ctx = RouteContext<"/api/admin/probashi/[id]">;

async function load(req: Request, ctx: Ctx) {
  const g = await requireStaff(req);
  if (g instanceof Response) return g;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return fail("invalid", 400);
  const [row] = await g.db.select({ id: sig.id, photoId: sig.photoId }).from(sig).where(eq(sig.id, id)).limit(1);
  return row ? { ...g, row } : fail("not_found", 404);
}

/** Approve: the signature and its photo become public. */
export async function PATCH(req: Request, ctx: Ctx) {
  const l = await load(req, ctx);
  if (l instanceof Response) return l;
  if (l.row.photoId) await setImagePublic(l.db, l.row.photoId, true);
  await l.db.update(sig).set({ status: "approved", reviewedBy: l.staff.id, reviewedAt: Math.floor(Date.now() / 1000) }).where(eq(sig.id, l.row.id));
  return json({ ok: true });
}

/** Refuse or remove: the signature and its photo are deleted for good. */
export async function DELETE(req: Request, ctx: Ctx) {
  const l = await load(req, ctx);
  if (l instanceof Response) return l;
  await l.db.delete(sig).where(eq(sig.id, l.row.id));
  if (l.row.photoId) await deleteImage(l.db, l.row.photoId);
  return json({ ok: true });
}
