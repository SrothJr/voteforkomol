"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import { Card, ErrorNote, errorText, type AdminT } from "./ui";
import { statEvents } from "@/features/stats/events";
import type { StatsReport } from "@/features/stats/server";
import { formatNumber, toBnDigits } from "@/lib/site";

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
  const dayLabel = (day: string) => {
    const [, m, d] = day.split("-");
    const label = `${Number(d)}/${Number(m)}`;
    return lang === "bn" ? toBnDigits(label) : label;
  };
  const busyDays = report.daily.filter((d) => Object.keys(d.counts).length > 0);
  const th = "px-1.5 py-1 text-right font-semibold whitespace-nowrap";

  return (
    <div className="space-y-3" data-testid="stats-tab">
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

      {busyDays.length > 0 && (
        <Card title={t.statsByDay}>
          <ul className="divide-y divide-line/60">
            {busyDays.map((d) => (
              <li key={d.day} className="flex gap-3 py-2">
                <span className="w-12 shrink-0 pt-0.5 font-bold">{dayLabel(d.day)}</span>
                <span className="flex flex-wrap gap-1.5">
                  {statEvents.filter((e) => d.counts[e]).map((e) => (
                    <span key={e} className="rounded-lg bg-page px-2 py-0.5 text-[14px]">
                      {t.statsEvents[e]} <b className="text-brand">{n(d.counts[e])}</b>
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card><p className="text-[15px]">{t.statsVisitors}</p></Card>
    </div>
  );
}
