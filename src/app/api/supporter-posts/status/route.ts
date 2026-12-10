import { site } from "@/lib/site";
import { inArray } from "drizzle-orm";
import { getDb } from "@/db/client";
import { supporterPosts } from "@/db/schema";
import { fail, json } from "@/lib/api";

/**
 * Status of the posts this phone submitted (ids kept in localStorage): GET /api/supporter-posts/status?ids=4,9
 * Returns only id + status — never content — so it reveals nothing about other people's posts.
 */
export async function GET(req: Request) {
  if (!site.kenoKomolEnabled) return fail("not_found", 404); // কেন কমল? paused (src/lib/site.ts)
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 20);
  if (!ids.length) return fail("invalid", 400);
  const rows = await getDb().select({ id: supporterPosts.id, status: supporterPosts.status })
    .from(supporterPosts).where(inArray(supporterPosts.id, ids));
  return json({ statuses: rows });
}
