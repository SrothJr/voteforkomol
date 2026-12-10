import "server-only";
import { getDb, type Db } from "@/db/client";
import { fail, sameOrigin } from "@/lib/api";
import { getStaff, type StaffUser } from "./session";

/**
 * Use at the top of every /api/admin handler:
 *   const g = await requireStaff(req, "admin"); if (g instanceof Response) return g;
 * Checks Origin on non-GET requests, the session, and (optionally) the admin role.
 */
export async function requireStaff(req: Request, role?: "admin"): Promise<{ db: Db; staff: StaffUser } | Response> {
  if (req.method !== "GET" && req.method !== "HEAD" && !sameOrigin(req)) return fail("bad_origin", 403);
  const db = getDb();
  const staff = await getStaff(db, req);
  if (!staff) return fail("unauthorized", 401);
  if (role === "admin" && staff.role !== "admin") return fail("forbidden", 403);
  return { db, staff };
}
