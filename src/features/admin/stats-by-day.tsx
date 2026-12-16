"use client";

import { useState } from "react";
import clsx from "clsx";
import { Card, type AdminT } from "./ui";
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
  const max = Math.max(1, ...days.map(dayTotal));
  const day = days[sel];
  const busy = days.filter((d) => dayTotal(d) > 0).reverse();

  return (
    <Card title={t.statsByDay}>
      {/* chart */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-1 text-[12px] text-muted">
          <span className="h-px flex-1 border-t border-dashed border-line" /> {n(max)}
        </div>
        <div className="flex h-36 items-end gap-[2px] pt-5 pr-6" role="group" aria-label={t.statsByDay}>
          {days.map((d, i) => {
            const v = dayTotal(d);
            return (
              <button key={d.day} type="button" onClick={() => setSel(i)} aria-pressed={i === sel}
                aria-label={`${label(d.day)}: ${n(v)}`} data-testid="stats-bar"
                className="group flex h-full min-w-0 flex-1 items-end rounded-t-[4px] focus-visible:outline-2 focus-visible:outline-brand">
                <span className={clsx("block w-full rounded-t-[4px] transition-colors",
                  v === 0 ? "h-[3px] rounded-[2px] bg-line" : i === sel ? "bg-brand-dark" : "bg-brand/55 group-active:bg-brand")}
                  style={v ? { height: `${Math.max(4, (v / max) * 100)}%` } : undefined} />
              </button>
            );
          })}
        </div>
        <div className="mt-1 flex justify-between pr-6 text-[12px] text-muted">
          <span>{label(days[0].day)}</span><span>{t.statsToday}</span>
        </div>
      </div>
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
