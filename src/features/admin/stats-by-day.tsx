"use client";

import { useState } from "react";
import { Card, type AdminT } from "./ui";
import { DayBars } from "./day-bars";
import { statGroups } from "@/features/stats/events";
import type { StatsReport } from "@/features/stats/server";
import { formatNumber, toBnDigits } from "@/lib/site";

type Day = StatsReport["daily"][number];
const dayTotal = (d: Day) => Object.values(d.counts).reduce((a, v) => a + v, 0);
const groupTotal = (d: Day, g: (typeof statGroups)[number]) => g.events.reduce((a, [e]) => a + (d.counts[e] ?? 0), 0);

/** Last 30 days: one bar per day (tap → that day's breakdown below), plus the same numbers as a table. */
export function StatsByDay({ t, lang, daily }: { t: AdminT; lang: "bn" | "en"; daily: Day[] }) {
  const days = [...daily].reverse(); // oldest → today, left → right
  const [sel, setSel] = useState(days.length - 1);
  const n = (v: number) => formatNumber(v, lang);
  const label = (day: string) => { const [, m, d] = day.split("-"); const s = `${Number(d)}/${Number(m)}`; return lang === "bn" ? toBnDigits(s) : s; };
  const day = days[sel];
  const busy = days.filter((d) => dayTotal(d) > 0).reverse();

  return (
    <Card title={t.statsByDay}>
      <DayBars values={days.map(dayTotal)} labels={days.map((d) => label(d.day))} selected={sel} onSelect={setSel}
        maxLabel={n} firstLabel={label(days[0].day)} lastLabel={t.statsToday} title={t.statsByDay} testId="stats-bar" />
      <p className="mt-1 text-center text-[13px] text-muted">{t.statsTapHint}</p>

      {/* selected day */}
      <div className="mt-3 rounded-xl bg-page p-3" data-testid="stats-day">
        <div className="mb-2 flex items-baseline justify-between">
          <span className="text-[17px] font-bold">{label(day.day)}</span>
          <span className="text-[15px] font-bold text-brand">{t.statsDayTotal.replace("{n}", n(dayTotal(day)))}</span>
        </div>
        {dayTotal(day) === 0 ? <p className="text-[15px] text-muted">{t.statsNothing}</p> : (
          <ul className="space-y-1.5">
            {statGroups.filter((g) => groupTotal(day, g) > 0).map((g) => (
              <li key={g.id} className="flex items-baseline justify-between gap-3 text-[15px]">
                <span className="font-semibold">{t.statsGroups[g.id]}</span>
                <span className="text-right text-muted">
                  {g.events.filter(([e]) => day.counts[e]).map(([e, kind]) => `${t.statsKinds[kind]} ${n(day.counts[e])}`).join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* table view */}
      {busy.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer py-1 text-[15px] font-bold text-brand">{t.statsAllDays}</summary>
          <table className="mt-1 w-full text-[14px]">
            <thead>
              <tr className="border-b border-line text-[12px] text-muted">
                <th className="py-1 text-left font-semibold">{t.statsDate}</th>
                {statGroups.map((g) => <th key={g.id} className="px-1 text-right font-semibold">{t.statsGroups[g.id]}</th>)}
                <th className="pl-1 text-right font-semibold">{t.statsAll}</th>
              </tr>
            </thead>
            <tbody>
              {busy.map((d) => (
                <tr key={d.day} className="border-b border-line/60 last:border-0">
                  <td className="py-1.5 font-semibold whitespace-nowrap">{label(d.day)}</td>
                  {statGroups.map((g) => <td key={g.id} className="px-1 text-right tabular-nums">{groupTotal(d, g) ? n(groupTotal(d, g)) : "–"}</td>)}
                  <td className="pl-1 text-right font-bold tabular-nums">{n(dayTotal(d))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </Card>
  );
}
