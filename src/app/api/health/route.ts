import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";

// Liveness + DB check for deploy smoke tests. No personal data.
export async function GET() {
  try {
    await getDb().run(sql`SELECT 1`);
    return Response.json({ ok: true, db: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false, db: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
