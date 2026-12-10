import { eq } from "drizzle-orm";
import { z } from "zod";
import { supporterPosts } from "@/db/schema";
import { deleteImage, setImagePublic } from "@/db/images";
import { fail, json, readJson } from "@/lib/api";
import { requireStaff } from "@/features/auth/guard";
import { SupporterFields, countPinned } from "@/features/supporters/server";
import { MAX_PINNED } from "@/features/supporters/types";

async function load(req: Request, ctx: RouteContext<"/api/admin/supporter-posts/[id]">) {
  const g = await requireStaff(req);
  if (g instanceof Response) return g;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return fail("invalid", 400);
  const [post] = await g.db.select().from(supporterPosts).where(eq(supporterPosts.id, id)).limit(1);
  if (!post) return fail("not_found", 404);
  return { ...g, post };
}

const Action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve") }),
  z.object({ action: z.literal("reject") }),
  z.object({ action: z.literal("edit"), fields: SupporterFields }),
  z.object({ action: z.literal("pin") }),
  z.object({ action: z.literal("unpin") }),
]);

/**
 * approve → public (photo too) · reject → hidden, photo deleted, unpinned · edit → fix typos (status unchanged)
 * · pin / unpin → approved posts only, at most MAX_PINNED pinned at a time.
 */
export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/supporter-posts/[id]">) {
  const l = await load(req, ctx);
  if (l instanceof Response) return l;
  const { db, post, staff } = l;
  const parsed = Action.safeParse(await readJson(req));
  if (!parsed.success) return fail("invalid", 400);
  const a = parsed.data;
  const reviewed = { reviewedBy: staff.id, reviewedAt: Math.floor(Date.now() / 1000) };

  if (a.action === "approve") {
    await db.update(supporterPosts).set({ status: "approved", ...reviewed }).where(eq(supporterPosts.id, post.id));
    if (post.photoId) await setImagePublic(db, post.photoId, true);
  } else if (a.action === "reject") {
    await db.update(supporterPosts).set({ status: "rejected", photoId: null, pinnedAt: null, pinnedBy: null, ...reviewed })
      .where(eq(supporterPosts.id, post.id));
    if (post.photoId) await deleteImage(db, post.photoId); // never keep photos we won't publish
  } else if (a.action === "pin") {
    if (post.status !== "approved") return fail("not_approved", 400);
    if (post.pinnedAt === null && (await countPinned(db)) >= MAX_PINNED) return fail("pin_limit", 409);
    await db.update(supporterPosts).set({ pinnedAt: Math.floor(Date.now() / 1000), pinnedBy: staff.id }).where(eq(supporterPosts.id, post.id));
  } else if (a.action === "unpin") {
    await db.update(supporterPosts).set({ pinnedAt: null, pinnedBy: null }).where(eq(supporterPosts.id, post.id));
  } else {
    await db.update(supporterPosts).set(a.fields).where(eq(supporterPosts.id, post.id));
  }
  return json({ ok: true });
}

export async function DELETE(req: Request, ctx: RouteContext<"/api/admin/supporter-posts/[id]">) {
  const l = await load(req, ctx);
  if (l instanceof Response) return l;
  await l.db.delete(supporterPosts).where(eq(supporterPosts.id, l.post.id));
  if (l.post.photoId) await deleteImage(l.db, l.post.photoId);
  return json({ ok: true });
}
