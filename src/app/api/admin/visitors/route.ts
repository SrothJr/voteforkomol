import { requireStaff } from "@/features/auth/guard";
import { visitorsReport } from "@/features/stats/visitors";
import { fail, json } from "@/lib/api";

/** Visitor numbers from Cloudflare Web Analytics for the staff panel. */
export async function GET(req: Request) {
  const g = await requireStaff(req);
  if (g instanceof Response) return g;
  try { return json(await visitorsReport()); }
  catch { return fail("analytics_unavailable", 502); }
}
