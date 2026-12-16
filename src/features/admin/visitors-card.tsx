"use client";

import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { api } from "./api";
import { Card, type AdminT } from "./ui";
import { DayBars } from "./day-bars";
import type { VisitorsReport } from "@/features/stats/visitors";
import { formatNumber, toBnDigits } from "@/lib/site";

const DASHBOARD = "https://dash.cloudflare.com/?to=/:account/web-analytics";

/** Visits and page views from Cloudflare Web Analytics: today / 7 / 30 days, a day chart, most viewed pages. */
export function VisitorsCard({ t, lang }: { t: AdminT; lang: "bn" | "en" }) {
  const [r, setR] = useState<VisitorsReport | "error" | null>(null);
  const [sel, setSel] = useState(29);
  useEffect(() => { api<VisitorsReport>("/api/admin/visitors").then((x) => setR(x.ok ? x.data : "error")); }, []);

  const more = (
    <a href={DASHBOARD} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-bold text-brand">
      {t.visitorsMore} <ExternalLink className="size-4" aria-hidden />
    </a>
  );
  if (r === null) return <Card title={t.visitorsTitle}><p className="text-muted">{t.loading}</p></Card>;
  if (r === "error" || !r.configured) {
    return <Card title={t.visitorsTitle}><p className="text-[15px] text-muted" data-testid="visitors-off">{r === "error" ? t.visitorsError : t.visitorsOff}</p>{more}</Card>;
  }

  const n = (v: number) => formatNumber(v, lang);
  const label = (day: string) => { const [, m, d] = day.split("-"); const s = `${Number(d)}/${Number(m)}`; return lang === "bn" ? toBnDigits(s) : s; };
  const sum = (days: number, k: "visits" | "views") => r.daily.slice(0, days).reduce((a, d) => a + d[k], 0);
  const days = [...r.daily].reverse();
  const day = days[sel];
  const page = (path: string) => {
    const en = path === "/en" || path.startsWith("/en/");
    const base = en ? path.slice(3) || "/" : path;
    const name = t.pageNames[base] ?? path;
    return en ? `${name} (English)` : name;
  };

  return (
    <Card title={t.visitorsTitle}>
      <div className="grid grid-cols-3 gap-2" data-testid="visitors-card">
        {([[t.statsToday, 1], [t.statsWeek, 7], [t.days30, 30]] as const).map(([name, d]) => (
          <div key={d} className="rounded-xl bg-page px-2 py-2.5 text-center">
            <div className="text-[13px] font-semibold text-muted">{name}</div>
            <div className="font-display text-[26px] leading-tight font-extrabold text-brand tabular-nums">{n(sum(d, "visits"))}</div>
            <div className="text-[12px] text-muted">{t.visitsLabel}</div>
            <div className="mt-1 text-[13px] tabular-nums">{t.viewsLabel} <b>{n(sum(d, "views"))}</b></div>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <DayBars values={days.map((d) => d.visits)} labels={days.map((d) => label(d.day))} selected={sel} onSelect={setSel}
          maxLabel={n} firstLabel={label(days[0].day)} lastLabel={t.statsToday} title={t.visitorsTitle} />
        <p className="mt-2 rounded-xl bg-page px-3 py-2 text-center text-[15px]">
          <b>{label(day.day)}</b> · {t.visitsLabel} <b className="text-brand">{n(day.visits)}</b> · {t.viewsLabel} <b>{n(day.views)}</b>
        </p>
      </div>

      {r.topPages.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-1 text-[15px] font-bold">{t.topPages}</h3>
          <ul className="divide-y divide-line/60">
            {r.topPages.map((p) => (
              <li key={p.path} className="flex justify-between py-1.5 text-[15px]">
                <span>{page(p.path)}</span><b className="tabular-nums">{n(p.views)}</b>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-3 text-[13px] text-muted">{t.visitorsNote}</p>
      {more}
    </Card>
  );
}
