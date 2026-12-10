import { eq } from "drizzle-orm";
import { komolPosts } from "@/db/schema";
import { deleteImage, putImage, setImagePublic } from "@/db/images";
import { bodyLimits, fail, json, tooLarge } from "@/lib/api";
import { requireStaff } from "@/features/auth/guard";
import { PostFields } from "@/features/komol-posts/server";

async function load(req: Request, ctx: RouteContext<"/api/admin/komol-posts/[id]">) {
  const g = await requireStaff(req);
  if (g instanceof Response) return g;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return fail("invalid", 400);
  const [post] = await g.db.select().from(komolPosts).where(eq(komolPosts.id, id)).limit(1);
  if (!post) return fail("not_found", 404);
  return { ...g, post };
}

/** Edit: multipart { body, kind, published, photo?, removePhoto? }. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/komol-posts/[id]">) {
  const l = await load(req, ctx);
  if (l instanceof Response) return l;
  const { db, post } = l;
  if (tooLarge(req, bodyLimits.komolPost)) return fail("too_large", 413);
  const form = await req.formData().catch(() => null);
  if (!form) return fail("invalid", 400);
  const parsed = PostFields.safeParse({
    body: form.get("body") ?? undefined, kind: form.get("kind") ?? undefined, published: form.get("published") ?? undefined,
  });
  if (!parsed.success) return fail("invalid", 400);

  let photoId = post.photoId;
  const photo = form.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const put = await putImage(db, new Uint8Array(await photo.arrayBuffer()), "post", parsed.data.published);
    if (!put.ok) return fail(put.error, 400);
    photoId = put.id;
  } else if (form.get("removePhoto") === "1") {
    photoId = null;
  }
  await db.update(komolPosts)
    .set({ ...parsed.data, photoId, updatedAt: Math.floor(Date.now() / 1000) })
    .where(eq(komolPosts.id, post.id));
  if (post.photoId && post.photoId !== photoId) await deleteImage(db, post.photoId);
  else if (photoId) await setImagePublic(db, photoId, parsed.data.published); // hide/show the photo with the post
  return json({ ok: true });
}

export async function DELETE(req: Request, ctx: RouteContext<"/api/admin/komol-posts/[id]">) {
  const l = await load(req, ctx);
  if (l instanceof Response) return l;
  await l.db.delete(komolPosts).where(eq(komolPosts.id, l.post.id));
  if (l.post.photoId) await deleteImage(l.db, l.post.photoId);
  return json({ ok: true });
}
