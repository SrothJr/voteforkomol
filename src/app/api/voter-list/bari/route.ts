import { requireVoterAccess } from "@/features/voter-list/access";
import { bariVoters } from "@/features/voter-list/server";
import { fail, json } from "@/lib/api";

/** GET ?area=0289&key=<bari key>[&gender=male|female] → everybody of that bari. */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const area = p.get("area") ?? "", key = p.get("key") ?? "", gender = p.get("gender") || undefined;
  if (!/^\d{4}$/.test(area) || !key || key.length > 60 || (gender && gender !== "male" && gender !== "female")) return fail("invalid", 400);
  const g = await requireVoterAccess(req);
  if (g instanceof Response) return g;
  const out = await bariVoters(g.db, area, key, gender as "male" | "female" | undefined);
  return out ? json(out) : fail("not_found", 404);
}
