import { z } from "zod";
import { fail, json } from "@/lib/api";
import { requireStaff } from "@/features/auth/guard";
import { SupporterPageQuery, countPending, listSupporterPosts } from "@/features/supporters/server";

const Query = SupporterPageQuery.extend({ status: z.enum(["pending", "approved", "rejected"]).default("pending") });

/** Moderation queue: GET /api/admin/supporter-posts?status=pending&cursor=… (+ pending count for the tab badge). */
export async function GET(req: Request) {
  const g = await requireStaff(req);
  if (g instanceof Response) return g;
  const q = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!q.success) return fail("invalid", 400);
  const { status, ...page } = q.data;
  const [list, pending] = await Promise.all([listSupporterPosts(g.db, status, { ...page, withStaff: g.staff.role === "admin" }), countPending(g.db)]);
  return json({ ...list, pending });
}
