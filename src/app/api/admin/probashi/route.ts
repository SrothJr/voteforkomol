import { z } from "zod";
import { requireStaff } from "@/features/auth/guard";
import { SignatureQuery, listSignatures, signatureTotals } from "@/features/probashi/server";
import { fail, json } from "@/lib/api";

const Query = SignatureQuery.extend({ status: z.enum(["pending", "approved"]).default("pending") });

/** Staff list: GET /api/admin/probashi?status=pending&cursor=… → { items, next, pending, approved } */
export async function GET(req: Request) {
  const g = await requireStaff(req);
  if (g instanceof Response) return g;
  const q = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!q.success) return fail("invalid", 400);
  const [page, pending, approved] = await Promise.all([
    listSignatures(g.db, q.data.status, { cursor: q.data.cursor, limit: 40 }),
    signatureTotals(g.db, "pending"), signatureTotals(g.db, "approved"),
  ]);
  return json({ ...page, pending: pending.total, approved: approved.total });
}
