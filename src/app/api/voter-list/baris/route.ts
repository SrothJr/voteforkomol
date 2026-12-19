import { requireVoterAccess } from "@/features/voter-list/access";
import { areaBaris } from "@/features/voter-list/server";
import { fail, json } from "@/lib/api";

/** GET ?area=0289 → the area's bari names with counts. */
export async function GET(req: Request) {
  const area = new URL(req.url).searchParams.get("area") ?? "";
  if (!/^\d{4}$/.test(area)) return fail("invalid", 400);
  const g = await requireVoterAccess(req);
  if (g instanceof Response) return g;
  return json({ baris: await areaBaris(g.db, area) });
}
