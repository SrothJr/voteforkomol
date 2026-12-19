"use client";

import { useMemo, useState } from "react";
import { ImageIcon, X } from "lucide-react";
import clsx from "clsx";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { SlipPicture } from "@/features/voter-slip/slip-picture";
import type { VoterResult } from "@/features/voter-slip/types";
import { ageOn, fill } from "./client";
import type { ListArea, ListVoter } from "./types";

type T = Dictionary["voterList"];
export type CardProps = {
  t: T; slip: Dictionary["slip"]; p: Dictionary["photocard"]; lang: "bn" | "en";
  n: (v: number | string) => string; areaOf: (code: string) => ListArea | undefined;
};

/** One voter: everything from the EC list, plus the slip picture on demand (drawn on the phone). */
export function VoterCard({ v, t, slip, p, lang, n, areaOf }: CardProps & { v: ListVoter }) {
  const [picture, setPicture] = useState(false);
  const area = areaOf(v.areaCode);
  const [y, m, d] = v.dob.split("-");
  const male = v.gender === "male";
  const rows: [string, string][] = [
    [t.father, v.father],
    [t.mother, v.mother],
    [t.dob, `${n(`${d}/${m}/${y}`)} · ${fill(t.years, { n: n(ageOn(v.dob)) })}`],
    [t.occupation, v.occupation || "—"],
    [t.address, v.address],
    [t.voterNo, n(v.voterNo)],
  ];
  // stable object: SlipPicture redraws whenever it gets a new one
  const full = useMemo<VoterResult | null>(
    () => (area ? { ...v, area: { code: area.code, name: area.name, ward: area.ward } } : null), [v, area]);

  return (
    <article className="rounded-2xl bg-card p-4 shadow-sm" data-testid="voter-card">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-voter text-[19px] leading-snug font-bold">{v.name}</h3>
        <span className="shrink-0 rounded-lg bg-chip px-2 py-1 text-center text-[13px] leading-tight font-semibold text-muted">
          {t.serial}<span className="block text-[17px] font-bold text-ink">{n(v.serial)}</span>
        </span>
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px]">
        <span className={clsx("rounded-full px-2 py-0.5 font-semibold", male ? "bg-[#e3eefc] text-[#1d4f91]" : "bg-[#fce4ef] text-[#9c2257]")}>
          {male ? t.male : t.female}
        </span>
        {area && <span className="text-muted">{t.ward} {n(area.ward)} · {area.name}</span>}
      </p>
      <dl className="mt-3 grid grid-cols-[5.5rem_1fr] gap-x-2 gap-y-1.5 text-[15px]">
        {rows.map(([k, val]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd className="font-voter leading-snug font-medium">{val}</dd>
          </div>
        ))}
      </dl>
      {full && (
        <button type="button" onClick={() => setPicture((x) => !x)}
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-soft font-bold text-brand active:opacity-80">
          {picture ? <><X className="size-5" aria-hidden /> {t.hidePicture}</> : <><ImageIcon className="size-5" aria-hidden /> {t.slipPicture}</>}
        </button>
      )}
      {picture && full && <div className="mt-3"><SlipPicture v={full} t={slip} p={p} lang={lang} /></div>}
    </article>
  );
}
