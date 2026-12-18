"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import clsx from "clsx";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { toBnDigits } from "@/lib/site";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { SEARCH_LIMITS, type SearchResponse, type VoterResult } from "./types";
import { SlipPicture } from "./slip-picture";
import { nameKey } from "./search-key";

const input = "font-voter h-12 w-full rounded-xl border border-line bg-page px-3 text-[17px] outline-none focus:border-brand focus:bg-card";

type T = Dictionary["slip"];

/** Voter search (name; father's name, gender, mother, ward, birth year, bari optional) → pick yourself → slip picture. */
export function SlipSearch({ t, p, lang }: { t: T; p: Dictionary["photocard"]; lang: "bn" | "en" }) {
  const [name, setName] = useState("");
  const [father, setFather] = useState("");
  const [gender, setGender] = useState<"male" | "female" | null>(null);
  // optional details to narrow down namesakes
  const [showMore, setShowMore] = useState(false);
  const [mother, setMother] = useState("");
  const [ward, setWard] = useState<number | null>(null);
  const [year, setYear] = useState("");
  const [bari, setBari] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const token = useRef<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [armed, setArmed] = useState(false); // load the spam check only once the visitor starts typing
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [found, setFound] = useState<SearchResponse | null>(null);
  const [picked, setPicked] = useState<VoterResult | null>(null);
  const top = useRef<HTMLElement>(null);
  // results/details appear below the intro card: bring them into view on a phone
  useEffect(() => { if (found || picked) top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [found, picked]);
  const err = (code: string) => (t.errors as Record<string, string>)[code] ?? t.errors.generic;
  const n = (v: string | number) => (lang === "bn" ? toBnDigits(v) : String(v));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setFound(null); setPicked(null);
    if (!name.trim()) return setError(err("invalid"));
    // same rule as the server (search key ≥ 2 letters), but says which field is too short
    const short = (v: string) => [...nameKey(v)].length < SEARCH_LIMITS.minKey;
    if (short(name)) return setError(err("too_short"));
    if (father.trim() && short(father)) return setError(err("father_short"));
    const y = year.trim().replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
    if (y && (!/^\d{4}$/.test(y) || +y < 1900 || +y > 2015)) return setError(err("year"));
    setBusy(true);
    setArmed(true);
    // the background spam check can take a while on a slow phone
    for (let waited = 0; !token.current && waited < 20_000; waited += 200) await new Promise((done) => setTimeout(done, 200));
    if (!token.current) { setBusy(false); return setError(err("captcha")); }
    try {
      const res = await fetch("/api/voters/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(), father: father.trim() || undefined, gender: gender ?? undefined, token: token.current,
          mother: mother.trim() || undefined, ward: ward ?? undefined, year: y || undefined, bari: bari.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<SearchResponse> & { error?: string };
      if (!res.ok || !data.results) throw new Error(data.error ?? "generic");
      setFound({ results: data.results, more: !!data.more, excluded: data.excluded ?? { count: 0, by: [] } });
      if (data.more) setShowMore(true);
      if (data.results.length === 1) setPicked(data.results[0]);
    } catch (x) {
      setError(err(x instanceof Error ? x.message : "network"));
    } finally {
      setBusy(false);
      setResetKey((k) => k + 1); // tokens are single-use
    }
  }

  if (picked) {
    return (
      <div ref={top as React.RefObject<HTMLDivElement>} className="scroll-mt-16 space-y-3">
        <SlipPicture v={picked} t={t} p={p} lang={lang} />
        <details className="rounded-2xl bg-card shadow-sm" data-testid="slip-text">
          <summary className="cursor-pointer px-4 py-3 font-bold text-brand">{t.asText}</summary>
          <div className="px-2 pb-2"><SlipDetails v={picked} t={t} n={n} /></div>
        </details>
        <div className="grid grid-cols-2 gap-2">
          {found && found.results.length > 1 && (
            <button type="button" onClick={() => setPicked(null)} className="h-12 rounded-xl bg-chip font-bold active:bg-chip-hover">{t.backToList}</button>
          )}
          <button type="button" onClick={() => { setPicked(null); setFound(null); }}
            className={`flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-soft font-bold text-brand active:opacity-80 ${found && found.results.length > 1 ? "" : "col-span-2"}`}>
            <RotateCcw className="size-5" aria-hidden /> {t.searchAgain}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <form ref={formRef} onSubmit={submit} onFocus={() => setArmed(true)} className="space-y-4 rounded-2xl bg-card p-4 shadow-sm" aria-label={t.formTitle} data-testid="slip-form">
        <div>
          <h2 className="text-[19px] font-bold">{t.formTitle}</h2>
          <p className="mt-1 text-[15px] leading-snug text-muted">{t.formHint}</p>
        </div>
        <label className="block">
          <span className="mb-1 block font-semibold">{t.nameLabel}</span>
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={SEARCH_LIMITS.input}
            placeholder={t.namePlaceholder} name="name" autoComplete="off" required />
        </label>
        <label className="block">
          <span className="mb-1 flex items-baseline justify-between gap-2">
            <span className="font-semibold">{t.fatherLabel}</span>
            <span className="text-[14px] text-muted">{t.fatherHint}</span>
          </span>
          <input className={input} value={father} onChange={(e) => setFather(e.target.value)} maxLength={SEARCH_LIMITS.input}
            placeholder={t.fatherPlaceholder} name="father" autoComplete="off" />
        </label>
        <div role="group" aria-label={t.genderLabel}>
          <span className="mb-1 flex items-baseline justify-between gap-2">
            <span className="font-semibold">{t.genderLabel}</span>
            <span className="text-[14px] text-muted">{t.optional}</span>
          </span>
          {/* segmented toggle: tap again to clear (= everyone) */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-chip p-1">
            {(["male", "female"] as const).map((g) => (
              <button key={g} type="button" aria-pressed={gender === g} onClick={() => setGender(gender === g ? null : g)} data-testid={`slip-gender-${g}`}
                className={clsx("h-10 rounded-lg text-[16px] font-bold transition-colors", gender === g ? "bg-card text-brand shadow-sm" : "text-muted active:bg-chip-hover")}>
                {g === "male" ? t.male : t.female}
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-line">
          <button type="button" onClick={() => setShowMore((v) => !v)} aria-expanded={showMore} data-testid="slip-more-toggle"
            className="flex w-full items-center gap-2 px-3 py-3 text-left font-bold text-brand">
            <SlidersHorizontal className="size-5 shrink-0" aria-hidden />
            <span className="flex-1">{t.moreToggle}</span>
            <ChevronDown className={clsx("size-5 shrink-0 transition-transform", showMore && "rotate-180")} aria-hidden />
          </button>
          {showMore && (
            <div className="space-y-4 border-t border-line p-3">
              <p className="text-[15px] leading-snug text-muted">{t.moreHint}</p>
              <label className="block">
                <span className="mb-1 block font-semibold">{t.motherLabel}</span>
                <input className={input} value={mother} onChange={(e) => setMother(e.target.value)} maxLength={SEARCH_LIMITS.input}
                  placeholder={t.motherPlaceholder} name="mother" autoComplete="off" />
              </label>
              <div>
                <span className="mb-1 block font-semibold">{t.wardLabel}</span>
                <div className="grid grid-cols-9 gap-1">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((w) => (
                    <button key={w} type="button" onClick={() => setWard(ward === w ? null : w)} aria-pressed={ward === w} data-testid={`slip-ward-${w}`}
                      className={clsx("h-11 rounded-lg text-[17px] font-bold", ward === w ? "bg-brand text-white" : "bg-chip active:bg-chip-hover")}>
                      {n(w)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block font-semibold">{t.yearLabel}</span>
                  <input className={input} value={year} onChange={(e) => setYear(e.target.value)} maxLength={4} inputMode="numeric"
                    placeholder={t.yearPlaceholder} name="year" autoComplete="off" />
                </label>
                <label className="block">
                  <span className="mb-1 block font-semibold">{t.bariLabel}</span>
                  <input className={input} value={bari} onChange={(e) => setBari(e.target.value)} maxLength={SEARCH_LIMITS.input}
                    placeholder={t.bariPlaceholder} name="bari" autoComplete="off" />
                </label>
              </div>
            </div>
          )}
        </div>
        {armed && <TurnstileWidget onToken={(v) => { token.current = v; }} lang={lang} resetKey={resetKey} />}
        {error && <p role="alert" data-testid="slip-error" className="rounded-lg bg-red-50 p-3 font-semibold text-red-700">{error}</p>}
        <button type="submit" disabled={busy}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand font-bold text-white active:bg-brand-dark disabled:opacity-60">
          <Search className="size-5" aria-hidden /> {busy ? t.searching : t.search}
        </button>
      </form>

      {found && (
        <section ref={top} className="scroll-mt-16 space-y-2" aria-live="polite" data-testid="slip-results">
          {found.results.length === 0 ? (
            <div className="rounded-2xl bg-card p-4 shadow-sm">
              <p className="font-bold">{t.noneTitle}</p>
              {found.excluded.count > 0 ? (
                <div data-testid="slip-excluded">
                  <p className="mt-2 text-[15px] leading-snug">
                    {t.excluded
                      .replace("{count}", n(found.excluded.count))
                      .replace("{fields}", found.excluded.by.length ? found.excluded.by.map((r) => t.detailNames[r]).join(", ") : t.detailsTogether)}
                  </p>
                  <button type="button" onClick={() => {
                    setMother(""); setWard(null); setYear(""); setBari(""); setGender(null); setFound(null);
                    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }} className="mt-3 flex h-11 w-full items-center justify-center rounded-lg bg-brand-soft font-bold text-brand active:opacity-80">
                    {t.clearDetails}
                  </button>
                </div>
              ) : (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] text-muted">
                  {t.noneTips.map((tip) => <li key={tip}>{tip}</li>)}
                </ul>
              )}
            </div>
          ) : (
            <>
              <p className="px-1 font-semibold text-muted">{t.pickYou}</p>
              {found.results.map((v) => (
                <button key={v.voterNo} type="button" onClick={() => setPicked(v)}
                  className="flex w-full items-center gap-3 rounded-2xl bg-card p-4 text-left shadow-sm active:bg-page">
                  <span className="min-w-0 flex-1 font-voter">
                    <span className="block text-[18px] font-bold">{v.name}</span>
                    <span className="block text-[15px] leading-snug text-muted">{t.father}: {v.father} · {t.mother}: {v.mother}</span>
                    <span className="block text-[15px] leading-snug text-muted">
                      {v.area.name} · {t.ward} {n(v.area.ward)} · {t.born} {n(v.dob.slice(0, 4))}
                    </span>
                  </span>
                  <ChevronRight className="size-6 shrink-0 text-muted" aria-hidden />
                </button>
              ))}
              {found.more && (
                <div className="rounded-xl bg-gold-soft p-3 text-[15px] font-semibold text-[#6b5500]">
                  <p>{t.more}</p>
                  <button type="button" onClick={() => { setShowMore(true); formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                    className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-card font-bold text-brand active:opacity-80">
                    <SlidersHorizontal className="size-5" aria-hidden /> {t.narrowDown}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}

/** The slip's information as a card (the shareable picture comes from this data in the next step). */
function SlipDetails({ v, t, n }: { v: VoterResult; t: T; n: (v: string | number) => string }) {
  const [y, m, d] = v.dob.split("-");
  const rows: [string, string][] = [
    [t.serial, `${n(v.serial)} (${v.gender === "male" ? t.male : t.female})`],
    [t.name, v.name],
    [t.father, v.father],
    [t.mother, v.mother],
    [t.dob, n(`${d}/${m}/${y}`)],
    [t.voterNo, n(v.voterNo)],
    [t.wardArea, `${t.ward} ${n(v.area.ward)} • ${v.area.name} (${n(v.area.code)})`],
    [t.address, v.address],
    [t.centre, t.centreSoon],
  ];
  return (
    <section className="overflow-hidden rounded-2xl bg-[#0d4d2b] text-white shadow-sm" data-testid="slip-details">
      <h2 className="bg-gold px-4 py-2 text-center font-display text-[20px] font-extrabold text-[#3d2f00]">{t.cardTitle}</h2>
      <dl className="divide-y divide-white/15 px-4 py-1">
        {rows.map(([k, val]) => (
          <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-2 py-2">
            <dt className="text-[15px] text-white/75">{k}</dt>
            <dd className="font-voter font-semibold leading-snug">{val}</dd>
          </div>
        ))}
      </dl>
      <p className="px-4 pb-3 text-[13px] text-white/60">{t.source}</p>
    </section>
  );
}
