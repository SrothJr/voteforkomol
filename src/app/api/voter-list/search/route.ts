import { requireVoterAccess } from "@/features/voter-list/access";
import { searchNames } from "@/features/voter-list/server";
import { fail, json } from "@/lib/api";

/** GET ?q=<name>[&ward=3|&area=0289][&gender=male|female] → voters whose name starts like that. */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const q = (p.get("q") ?? "").trim().slice(0, 60), area = p.get("area") || undefined;
  const ward = p.get("ward") ? Number(p.get("ward")) : undefined, gender = p.get("gender") || undefined;
  if (!q || (area && !/^\d{4}$/.test(area)) || (ward !== undefined && !(ward >= 1 && ward <= 9))
    || (gender && gender !== "male" && gender !== "female")) return fail("invalid", 400);
  const g = await requireVoterAccess(req);
  if (g instanceof Response) return g;
  const out = await searchNames(g.db, q, { area, ward, gender: gender as "male" | "female" | undefined });
  return out ? json(out) : fail("too_short", 400);
}
