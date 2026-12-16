import "server-only";
import { gte, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { usageDaily } from "@/db/schema";
import { dhakaDay, type StatEvent } from "./events";

/** +1 for today's row of this event (one D1 write). */
export async function countEvent(db: Db, event: StatEvent) {
  await db.insert(usageDaily).values({ day: dhakaDay(), event, count: 1 })
    .onConflictDoUpdate({ target: [usageDaily.day, usageDaily.event], set: { count: sql`${usageDaily.count} + 1` } });
}

export type StatsReport = {
  today: string;
  total: Record<string, number>;
  /** last `days` days, newest first: { day, counts } */
  daily: { day: string; counts: Record<string, number> }[];
};

/** Totals since the start + one row per day for the last `days` days (2 small D1 reads). */
export async function statsReport(db: Db, days = 30): Promise<StatsReport> {
  const today = dhakaDay();
  const from = dhakaDay(Date.now() - (days - 1) * 86_400_000);
  const totals = await db.select({ event: usageDaily.event, n: sql<number>`sum(${usageDaily.count})` })
    .from(usageDaily).groupBy(usageDaily.event);
  const rows = await db.select().from(usageDaily).where(gte(usageDaily.day, from));
  const byDay = new Map<string, Record<string, number>>();
  for (let i = 0; i < days; i++) byDay.set(dhakaDay(Date.now() - i * 86_400_000), {});
  for (const r of rows) { const d = byDay.get(r.day); if (d) d[r.event] = r.count; }
  return {
    today,
    total: Object.fromEntries(totals.map((t) => [t.event, Number(t.n)])),
    daily: [...byDay].map(([day, counts]) => ({ day, counts })),
  };
}
