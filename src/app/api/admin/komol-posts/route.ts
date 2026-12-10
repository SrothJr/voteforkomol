import { komolPosts } from "@/db/schema";
import { putImage } from "@/db/images";
import { bodyLimits, fail, json, tooLarge } from "@/lib/api";
import { requireStaff } from "@/features/auth/guard";
import { PageQuery, PostFields, listKomolPosts } from "@/features/komol-posts/server";

/** All posts incl. hidden ones (staff). */
export async function GET(req: Request) {
  const g = await requireStaff(req);
  if (g instanceof Response) return g;
  const q = PageQuery.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!q.success) return fail("invalid", 400);
  return json(await listKomolPosts(g.db, { ...q.data, includeHidden: true, withAuthor: g.staff.role === "admin" }));
}

/** New post: multipart form { body, kind, published, photo? } — photo already resized on the phone. */
export async function POST(req: Request) {
  const g = await requireStaff(req);
  if (g instanceof Response) return g;
  if (tooLarge(req, bodyLimits.komolPost)) return fail("too_large", 413);
  const form = await req.formData().catch(() => null);
  if (!form) return fail("invalid", 400);
  const parsed = PostFields.safeParse({
    body: form.get("body") ?? undefined, kind: form.get("kind") ?? undefined, published: form.get("published") ?? undefined,
  });
  if (!parsed.success) return fail("invalid", 400);

  let photoId: string | null = null;
  const photo = form.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const put = await putImage(g.db, new Uint8Array(await photo.arrayBuffer()), "post", parsed.data.published);
    if (!put.ok) return fail(put.error, 400);
    photoId = put.id;
  }
  const [row] = await g.db.insert(komolPosts)
    .values({ ...parsed.data, photoId, createdBy: g.staff.id })
    .returning({ id: komolPosts.id });
  return json({ id: row.id }, { status: 201 });
}
