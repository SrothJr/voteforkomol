"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronRight, RotateCcw, Search } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { toBnDigits } from "@/lib/site";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { SEARCH_LIMITS, type SearchResponse, type VoterResult } from "./types";

const input = "h-12 w-full rounded-xl border border-line bg-page px-3 text-[17px] outline-none focus:border-brand focus:bg-card";

type T = Dictionary["slip"];
const BANGLA = /[\u0985-\u09B9\u09DC-\u09DF]/;

/** Voter search (name + father's name) → pick yourself → slip details. */
export function SlipSearch({ t, lang }: { t: T; lang: "bn" | "en" }) {
  const [name, setName] = useState("");
  const [father, setFather] = useState("");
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
    if (!name.trim() || !father.trim()) return setError(err("invalid"));
    if (!BANGLA.test(name) || !BANGLA.test(father)) return setError(err("not_bangla")); // the API checks this too
    setBusy(true);
    setArmed(true);
    // the background spam check can take a while on a slow phone
    for (let waited = 0; !token.current && waited < 20_000; waited += 200) await new Promise((done) => setTimeout(done, 200));
    if (!token.current) { setBusy(false); return setError(err("captcha")); }
    try {
      const res = await fetch("/api/voters/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), father: father.trim(), token: token.current }),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<SearchResponse> & { error?: string };
      if (!res.ok || !data.results) throw new Error(data.error ?? "generic");
      setFound({ results: data.results, more: !!data.more });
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
        <SlipDetails v={picked} t={t} n={n} />
        <p className="rounded-xl bg-gold-soft p-3 text-center text-[15px] font-semibold text-[#6b5500]">{t.pictureSoon}</p>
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
      <form onSubmit={submit} onFocus={() => setArmed(true)} className="space-y-4 rounded-2xl bg-card p-4 shadow-sm" aria-label={t.formTitle} data-testid="slip-form">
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
          <span className="mb-1 block font-semibold">{t.fatherLabel}</span>
          <input className={input} value={father} onChange={(e) => setFather(e.target.value)} maxLength={SEARCH_LIMITS.input}
            placeholder={t.fatherPlaceholder} name="father" autoComplete="off" required />
        </label>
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
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] text-muted">
                {t.noneTips.map((tip) => <li key={tip}>{tip}</li>)}
              </ul>
            </div>
          ) : (
            <>
              <p className="px-1 font-semibold text-muted">{t.pickYou}</p>
              {found.results.map((v) => (
                <button key={v.voterNo} type="button" onClick={() => setPicked(v)}
                  className="flex w-full items-center gap-3 rounded-2xl bg-card p-4 text-left shadow-sm active:bg-page">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[18px] font-bold">{v.name}</span>
                    <span className="block text-[15px] leading-snug text-muted">{t.father}: {v.father} · {t.mother}: {v.mother}</span>
                    <span className="block text-[15px] leading-snug text-muted">
                      {v.area.name} · {t.ward} {n(v.area.ward)} · {t.born} {n(v.dob.slice(0, 4))}
                    </span>
                  </span>
                  <ChevronRight className="size-6 shrink-0 text-muted" aria-hidden />
                </button>
              ))}
              {found.more && <p className="rounded-xl bg-gold-soft p-3 text-[15px] font-semibold text-[#6b5500]">{t.more}</p>}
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
            <dd className="font-semibold leading-snug">{val}</dd>
          </div>
        ))}
      </dl>
      <p className="px-4 pb-3 text-[13px] text-white/60">{t.source}</p>
    </section>
  );
}
