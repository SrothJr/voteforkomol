import { requireStaff } from "@/features/auth/guard";
import { statsReport } from "@/features/stats/server";
import { json } from "@/lib/api";

/** Usage totals for the staff panel (any staff member). */
export async function GET(req: Request) {
  const g = await requireStaff(req);
  if (g instanceof Response) return g;
  return json(await statsReport(g.db));
}
