import { getDb } from "@/db/client";
import { fail, json } from "@/lib/api";
import { PageQuery, listKomolPosts } from "@/features/komol-posts/server";

/** Public feed of Komol's published messages: GET /api/komol-posts?limit=5&cursor=<id> */
export async function GET(req: Request) {
  const q = PageQuery.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!q.success) return fail("invalid", 400);
  const page = await listKomolPosts(getDb(), { ...q.data, includeHidden: false });
  // Short browser cache: repeat visits within a minute don't hit the worker again.
  return json(page, { headers: { "Cache-Control": "public, max-age=60" } });
}
