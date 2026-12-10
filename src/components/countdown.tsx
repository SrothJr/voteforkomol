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

/** Small glass box for the home cover: "ভোটের বাকি / ৪১ দিন / ১০ ঘণ্টা ১৪ মিনিট". */
export function CountdownCompact({ lang, t }: { lang: "bn" | "en"; t: Labels & { countdownShort: string } }) {
  const now = useNow();
  const box = "rounded-xl bg-black/25 px-3 py-1.5 text-center text-white ring-1 ring-white/25 backdrop-blur-sm";
  if (now === null) return <div className={`${box} h-[72px] w-[104px]`} aria-hidden />;
  const r = remaining(now);
  if (r.done) return <p className={`${box} max-w-[150px] text-[14px] font-bold`}>{t.electionToday}</p>;
  const n = (v: number) => formatNumber(v, lang);
  return (
    <div className={box} role="timer" aria-label={`${t.countdownShort} ${n(r.days)} ${t.days}`}>
      <p className="text-[12px] leading-tight font-semibold text-white/85">{t.countdownShort}</p>
      <p className="font-display text-[26px] leading-none font-extrabold text-gold tabular-nums">
        {n(r.days)} <span className="text-[16px]">{t.days}</span>
      </p>
      <p className="text-[12px] leading-tight font-semibold text-white/85 tabular-nums">{n(r.hours)} {t.hours} {n(r.minutes)} {t.minutes}</p>
    </div>
  );
}

// Ticks every 30 s; null on the server so the static HTML never shows a stale number.
const useNow = () => useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 30_000) * 30_000, () => null);

export function Countdown({ lang, t }: { lang: "bn" | "en"; t: Labels }) {
  const now = useNow();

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
