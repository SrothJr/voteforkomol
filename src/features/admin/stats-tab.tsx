"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import { Card, ErrorNote, errorText, type AdminT } from "./ui";
import { statEvents } from "@/features/stats/events";
import type { StatsReport } from "@/features/stats/server";
import { formatNumber } from "@/lib/site";
import { StatsByDay } from "./stats-by-day";
import { VisitorsCard } from "./visitors-card";

/** Anonymous usage counts (posters, frames, photocards, installs). Visitor numbers live in Cloudflare Web Analytics. */
export function StatsTab({ t, lang }: { t: AdminT; lang: "bn" | "en" }) {
  const [report, setReport] = useState<StatsReport | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<StatsReport>("/api/admin/stats").then((r) => (r.ok ? setReport(r.data) : setError(errorText(t, r.error))));
  }, [t]);

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!report) return <p className="p-6 text-center text-muted">{t.loading}</p>;

  const n = (v: number | undefined) => formatNumber(v ?? 0, lang);
  const sumDays = (e: string, days: number) => report.daily.slice(0, days).reduce((a, d) => a + (d.counts[e] ?? 0), 0);
  const th = "px-1.5 py-1 text-right font-semibold whitespace-nowrap";

  return (
    <div className="space-y-3" data-testid="stats-tab">
      <VisitorsCard t={t} lang={lang} />
      <Card title={t.statsTitle}>
        <p className="mb-3 text-[14px] text-muted">{t.statsNote}</p>
        <table className="w-full text-[15px]">
          <thead>
            <tr className="border-b border-line text-[13px] text-muted">
              <th className="py-1 text-left font-semibold" />
              <th className={th}>{t.statsToday}</th>
              <th className={th}>{t.statsWeek}</th>
              <th className={th}>{t.statsAll}</th>
            </tr>
          </thead>
          <tbody>
            {statEvents.map((e) => (
              <tr key={e} className="border-b border-line/60 last:border-0">
                <td className="py-2 pr-1 font-semibold">{t.statsEvents[e]}</td>
                <td className="px-1.5 text-right tabular-nums">{n(sumDays(e, 1))}</td>
                <td className="px-1.5 text-right tabular-nums">{n(sumDays(e, 7))}</td>
                <td className="px-1.5 text-right font-bold text-brand tabular-nums" data-testid={`stat-total-${e}`}>{n(report.total[e])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <StatsByDay t={t} lang={lang} daily={report.daily} />

    </div>
  );
}
