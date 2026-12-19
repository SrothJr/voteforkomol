import { requireVoterAccess } from "@/features/voter-list/access";
import { listAreas } from "@/features/voter-list/server";
import { countEvent } from "@/features/stats/server";
import { json } from "@/lib/api";

/** GET → all voter areas with counts. Also tells the page whether it is unlocked (401 "locked" if not). */
export async function GET(req: Request) {
  const g = await requireVoterAccess(req, { count: false });
  if (g instanceof Response) return g;
  const areas = await listAreas(g.db);
  await countEvent(g.db, "voters_visit");
  return json({ areas });
}
