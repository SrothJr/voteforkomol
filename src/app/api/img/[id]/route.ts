import { getDb } from "@/db/client";
import { getImage } from "@/db/images";
import { getStaff } from "@/features/auth/session";

/**
 * Serves a stored photo. Public images are immutable (ids are never reused) → cached by the phone for a year,
 * so each photo costs one worker request per device. Non-public images (pending posts, hidden posts) only for staff.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/img/[id]">) {
  const id = (await ctx.params).id;
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(id)) return new Response("Not found", { status: 404 });
  const db = getDb();
  const img = await getImage(db, id);
  if (!img || (!img.isPublic && !(await getStaff(db, req)))) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.bytes), {
    headers: {
      "Content-Type": img.mime,
      "Cache-Control": img.isPublic ? "public, max-age=31536000, immutable" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
