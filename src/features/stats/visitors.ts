import "server-only";
import { getEnv } from "@/db/client";
import { site } from "@/lib/site";
import { dhakaDay } from "./events";

// Visitor numbers from Cloudflare Web Analytics (GraphQL Analytics API, dataset rumPageloadEventsAdaptiveGroups).
// Needs secrets CF_ACCOUNT_ID + CF_ANALYTICS_TOKEN (API token: Account → Account Analytics → Read).
// Ranges over ~a week come back sampled (1 in 10), so 30 days are asked as five exact 6-day windows in one request.

export type VisitorDay = { day: string; visits: number; views: number };
export type VisitorsReport =
  | { configured: false }
  | { configured: true; daily: VisitorDay[]; topPages: { path: string; views: number }[] };

type Group = { count: number; sum?: { visits: number }; dimensions: { datetimeHour?: string; requestPath?: string } };
const DAYS = 30, WINDOW = 6, DHAKA_MS = 6 * 3600_000;
let cache: { at: number; data: VisitorsReport } | null = null; // per isolate; numbers arrive minutes late anyway

export async function visitorsReport(): Promise<VisitorsReport> {
  const env = getEnv() as CloudflareEnv & { CF_ACCOUNT_ID?: string; CF_ANALYTICS_TOKEN?: string };
  if (!env.CF_ACCOUNT_ID || !env.CF_ANALYTICS_TOKEN) return { configured: false };
  if (cache && Date.now() - cache.at < 5 * 60_000) return cache.data;

  const host = new URL(site.url).hostname;
  // Bangladesh midnight after today = end of the range.
  const end = Date.parse(`${dhakaDay()}T00:00:00Z`) + 86_400_000 - DHAKA_MS;
  const iso = (ms: number) => new Date(ms).toISOString().replace(/\.\d+Z$/, "Z");
  const windows = Array.from({ length: DAYS / WINDOW }, (_, i) =>
    `w${i}: rumPageloadEventsAdaptiveGroups(limit: 200, filter: {datetime_geq: "${iso(end - (i + 1) * WINDOW * 86_400_000)}", datetime_lt: "${iso(end - i * WINDOW * 86_400_000)}", requestHost: "${host}"}) { count sum { visits } dimensions { datetimeHour } }`);
  const top = `top: rumPageloadEventsAdaptiveGroups(limit: 6, orderBy: [count_DESC], filter: {datetime_geq: "${iso(end - 7 * 86_400_000)}", requestHost: "${host}"}) { count dimensions { requestPath } }`;
  const query = `query { viewer { accounts(filter: {accountTag: "${env.CF_ACCOUNT_ID}"}) { ${windows.join(" ")} ${top} } } }`;

  const res = await fetch("https://api.cloudflare.com/client/v4/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.CF_ANALYTICS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const body = (await res.json().catch(() => null)) as { data?: { viewer?: { accounts?: Record<string, Group[]>[] } }; errors?: unknown[] | null } | null;
  const acc = body?.data?.viewer?.accounts?.[0];
  if (!res.ok || !acc || body?.errors?.length) throw new Error(`analytics ${res.status}`);

  const byDay = new Map<string, VisitorDay>();
  for (let i = 0; i < DAYS; i++) { const day = dhakaDay(Date.now() - i * 86_400_000); byDay.set(day, { day, visits: 0, views: 0 }); }
  for (let i = 0; i < DAYS / WINDOW; i++) {
    for (const g of acc[`w${i}`] ?? []) {
      const d = byDay.get(dhakaDay(Date.parse(g.dimensions.datetimeHour!)));
      if (d) { d.visits += g.sum?.visits ?? 0; d.views += g.count; }
    }
  }
  const data: VisitorsReport = {
    configured: true,
    daily: [...byDay.values()], // newest first
    topPages: (acc.top ?? []).map((g) => ({ path: g.dimensions.requestPath ?? "/", views: g.count })),
  };
  cache = { at: Date.now(), data };
  return data;
}
