"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Camera, PenLine } from "lucide-react";
import clsx from "clsx";
import Link from "@/components/link";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { CropDialog } from "@/features/poster/crop-dialog";
import { loadSource } from "@/features/poster/vision";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { localePath } from "@/i18n/config";
import { encodeCanvas, uploadLimits } from "@/lib/resize-image";
import { formatNumber } from "@/lib/site";
import { CountryPicker } from "./country-picker";
import { PROBASHI_LIMITS as L, countWords } from "./types";

export type FormT = Omit<Dictionary["probashi"], "staff">;
export type CropT = Pick<Dictionary["poster"], "cropTitle" | "cropHint" | "cancel" | "smaller" | "bigger" | "rotate" | "cropDone">;
type FieldName = "photo" | "name" | "country" | "ward" | "bari" | "message" | "consent";

const inputClass = "h-13 w-full rounded-xl border bg-page px-3 text-[17px] outline-none focus:border-brand focus:bg-card";

export function SignatureForm({ t, crop, lang, onSent }: { t: FormT; crop: CropT; lang: "bn" | "en"; onSent: (name: string) => void }) {
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [name, setName] = useState("");
  const [country, setCountry] = useState<string | null>(null);
  const [ward, setWard] = useState<number | null>(null);
  const [bari, setBari] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [cropSrc, setCropSrc] = useState<HTMLCanvasElement | null>(null);
  const [problem, setProblem] = useState<{ field: FieldName | null; code: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const token = useRef<string | null>(null); // a ref: submit() waits for it on slow connections
  const file = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const n = (v: number) => formatNumber(v, lang);
  const words = countWords(message);
  const errorText = problem && ((t.errors as Record<string, string>)[problem.code] ?? t.errors.generic);

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  function clear(field: FieldName) { setProblem((p) => (p?.field === field ? null : p)); }
  function refuse(field: FieldName, code: string = field) {
    setProblem({ field, code });
    formRef.current?.querySelector(`[data-field="${field}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try { setCropSrc(await loadSource(f, 1600)); } catch { refuse("photo", "not_image"); }
  }
  async function cropped(c: HTMLCanvasElement) {
    setCropSrc(null);
    try {
      const blob = await encodeCanvas(c, uploadLimits.probashi.maxBytes);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
      clear("photo");
    } catch { refuse("photo", "too_large"); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!photo) return refuse("photo");
    if (!name.trim()) return refuse("name");
    if (!country) return refuse("country");
    if (!ward) return refuse("ward");
    if (!bari.trim()) return refuse("bari");
    if (words < L.minWords || words > L.maxWords) return refuse("message");
    if (!consent) return refuse("consent");
    setProblem(null);
    setBusy(true);
    try {
      // The background spam check can take a while on a slow phone: wait for it instead of failing at once.
      for (let waited = 0; !token.current && waited < 20_000; waited += 200) await new Promise((done) => setTimeout(done, 200));
      if (!token.current) throw new Error("captcha");
      const f = new FormData();
      f.set("name", name.trim()); f.set("country", country); f.set("ward", String(ward)); f.set("bari", bari.trim());
      f.set("message", message.trim()); f.set("consent", "1");
      f.set("photo", photo.blob, photo.blob.type === "image/webp" ? "photo.webp" : "photo.jpg");
      f.set("cf-turnstile-response", token.current);
      const res = await fetch("/api/probashi-form", { method: "POST", body: f }).catch(() => { throw new Error("network"); });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "generic");
      onSent(name.trim());
    } catch (x) {
      setProblem({ field: null, code: x instanceof Error ? x.message : "generic" });
      setResetKey((k) => k + 1); // Turnstile tokens are single-use
    } finally {
      setBusy(false);
    }
  }

  const border = (f: FieldName) => (problem?.field === f ? "border-flag" : "border-line");
  const note = (f: FieldName) => problem?.field === f && <p role="alert" className="mt-1 text-[14px] font-semibold text-[#b3261e]">{errorText}</p>;
  const label = (s: ReactNode) => <span className="mb-1.5 block font-semibold">{s}</span>;

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="space-y-5 rounded-2xl bg-card p-4 shadow-sm" aria-labelledby="sign-title">
      <h2 id="sign-title" className="font-display text-[22px] font-extrabold">{t.formTitle}</h2>

      <div data-field="photo">
        <button type="button" onClick={() => file.current?.click()}
          className={clsx("flex w-full items-center gap-4 rounded-2xl border-2 border-dashed p-3 text-left active:bg-brand-soft",
            problem?.field === "photo" ? "border-flag" : "border-brand/35", !photo && "bg-brand-soft/60")}>
          {photo
            // eslint-disable-next-line @next/next/no-img-element -- local preview (blob URL)
            ? <img src={photo.url} alt="" className="size-24 shrink-0 rounded-2xl object-cover" data-testid="photo-preview" />
            : <span className="flex size-24 shrink-0 items-center justify-center rounded-2xl bg-card text-brand"><Camera className="size-9" aria-hidden /></span>}
          <span className="min-w-0 flex-1">
            <span className="block text-[18px] font-bold text-brand">{photo ? t.changePhoto : t.addPhoto}</span>
            <span className="block text-[14px] leading-snug text-muted">{t.photoHint}</span>
          </span>
        </button>
        <input ref={file} type="file" accept="image/*" hidden onChange={pick} data-testid="probashi-photo" />
        {note("photo")}
      </div>

      <label className="block" data-field="name">
        {label(t.name)}
        <input className={clsx(inputClass, border("name"))} value={name} onChange={(e) => { setName(e.target.value); clear("name"); }}
          maxLength={L.name} placeholder={t.namePlaceholder} autoComplete="name" name="name" />
        {note("name")}
      </label>

      <div data-field="country">
        {label(t.country)}
        <CountryPicker value={country} onChange={(c) => { setCountry(c); clear("country"); }} t={t} lang={lang} invalid={problem?.field === "country"} />
        {note("country")}
      </div>

      <fieldset data-field="ward">
        <legend className="mb-1.5 font-semibold">{t.ward}</legend>
        <div className="grid grid-cols-9 gap-1">
          {Array.from({ length: 9 }, (_, i) => i + 1).map((w) => (
            <button key={w} type="button" onClick={() => { setWard(w); clear("ward"); }} aria-pressed={ward === w} aria-label={t.wardN.replace("{n}", n(w))}
              className={clsx("h-12 rounded-lg font-display text-[19px] font-bold", ward === w ? "bg-brand text-white" : "bg-page text-ink active:bg-chip")}>
              {n(w)}
            </button>
          ))}
        </div>
        {note("ward")}
      </fieldset>

      <label className="block" data-field="bari">
        {label(t.bari)}
        <input className={clsx(inputClass, border("bari"))} value={bari} onChange={(e) => { setBari(e.target.value); clear("bari"); }}
          maxLength={L.bari} placeholder={t.bariPlaceholder} name="bari" />
        {note("bari")}
      </label>

      <div data-field="message">
        <label className="block">
          {label(<>{t.message} <span className="block text-[14px] font-normal text-muted">{t.messageHint}</span></>)}
          <textarea value={message} onChange={(e) => { setMessage(e.target.value); clear("message"); }} maxLength={L.message} rows={5}
            placeholder={t.messagePlaceholder} name="message"
            className={clsx("block w-full resize-y rounded-xl border bg-page p-3 text-[17px] leading-relaxed outline-none focus:border-brand focus:bg-card", border("message"))} />
        </label>
        <WordMeter words={words} t={t} n={n} />
        {note("message")}
      </div>

      <div data-field="consent">
        <label className={clsx("flex items-start gap-3 rounded-xl border bg-gold-soft p-3 text-[15px] leading-snug", problem?.field === "consent" ? "border-flag" : "border-transparent")}>
          <input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); clear("consent"); }} name="consent" className="mt-0.5 size-6 shrink-0 accent-[var(--color-brand)]" />
          {t.consent}
        </label>
        {note("consent")}
        <Link href={localePath(lang, "/privacy")} className="mt-2 inline-block px-1 text-[14px] font-semibold text-brand underline underline-offset-2">{t.privacyLink}</Link>
      </div>

      <TurnstileWidget onToken={(v) => { token.current = v; }} lang={lang} resetKey={resetKey} />
      {problem && !problem.field && <p role="alert" className="rounded-lg bg-[#fde8e8] px-3 py-2 font-semibold text-[#b3261e]">{errorText}</p>}
      <button type="submit" disabled={busy}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[18px] font-bold text-white active:bg-brand-dark disabled:opacity-60">
        <PenLine className="size-5" aria-hidden /> {busy ? t.sending : t.submit}
      </button>

      {cropSrc && <CropDialog src={cropSrc} t={crop} aspect={1} outMax={uploadLimits.probashi.maxSide} autoFace={false} round
        onDone={cropped} onCancel={() => setCropSrc(null)} />}
    </form>
  );
}

/** Fills up to 30 words; green once the comment is long enough. */
function WordMeter({ words, t, n }: { words: number; t: FormT; n: (v: number) => string }) {
  const over = words > L.maxWords, ok = words >= L.minWords && !over;
  return (
    <div className="mt-2">
      <div className="relative h-1.5 overflow-hidden rounded-full bg-chip" aria-hidden>
        <div className={clsx("h-full rounded-full transition-[width]", over ? "bg-flag" : ok ? "bg-brand" : "bg-gold")} style={{ width: `${Math.min(100, (words / L.maxWords) * 100)}%` }} />
        <span className="absolute inset-y-0 w-0.5 bg-card" style={{ left: `${(L.minWords / L.maxWords) * 100}%` }} />
      </div>
      <p className="mt-1 flex justify-between text-[14px]" data-testid="words">
        <span className="text-muted">{t.wordsNow.replace("{n}", n(words))}</span>
        <span className={clsx("font-semibold", over ? "text-[#b3261e]" : ok ? "text-brand" : "text-muted")}>
          {over ? t.wordsOver.replace("{n}", n(words - L.maxWords)) : ok ? t.wordsOk : t.wordsMore.replace("{n}", n(L.minWords - words))}
        </span>
      </p>
    </div>
  );
}
