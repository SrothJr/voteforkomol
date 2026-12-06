"use client";

import { useSyncExternalStore } from "react";
import { formatNumber, site } from "@/lib/site";

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 30_000);
  return () => clearInterval(id);
}

type Labels = { days: string; hours: string; minutes: string; electionToday: string };

function remaining(now: number) {
  const ms = Math.max(0, new Date(site.electionDate).getTime() - now);
  return {
    done: ms === 0,
    days: Math.floor(ms / 86_400_000),
    hours: Math.floor(ms / 3_600_000) % 24,
    minutes: Math.floor(ms / 60_000) % 60,
  };
}

export function Countdown({ lang, t }: { lang: "bn" | "en"; t: Labels }) {
  // Ticks every 30 s; null on the server so the static HTML never shows a stale number.
  const now = useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 30_000) * 30_000, () => null);

  if (now === null) return <div className="h-[92px]" aria-hidden />;
  const r = remaining(now);
  if (r.done) return <p className="py-4 text-center text-lg font-bold text-brand">{t.electionToday}</p>;

  const cells = [
    [r.days, t.days],
    [r.hours, t.hours],
    [r.minutes, t.minutes],
  ] as const;
  return (
    <div className="grid grid-cols-3 gap-2">
      {cells.map(([value, label]) => (
        <div key={label} className="rounded-xl bg-gradient-to-b from-brand to-brand-dark py-2.5 text-center text-white shadow-sm">
          <div className="font-display text-[34px] leading-tight font-extrabold tabular-nums">{formatNumber(value, lang)}</div>
          <div className="text-[15px] font-semibold text-white/90">{label}</div>
        </div>
      ))}
    </div>
  );
}
