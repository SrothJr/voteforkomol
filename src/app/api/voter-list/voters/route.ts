import { requireVoterAccess } from "@/features/voter-list/access";
import { areaPage } from "@/features/voter-list/server";
import { fail, json } from "@/lib/api";

/** GET ?area=0289&gender=male&after=<serial> → next page of that area's male or female list. */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const area = p.get("area") ?? "", gender = p.get("gender"), after = Number(p.get("after") ?? 0);
  if (!/^\d{4}$/.test(area) || (gender !== "male" && gender !== "female") || !Number.isInteger(after) || after < 0) return fail("invalid", 400);
  const g = await requireVoterAccess(req);
  if (g instanceof Response) return g;
  return json(await areaPage(g.db, area, gender, after));
}
