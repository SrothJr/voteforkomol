"use client";

import { useRef, useState } from "react";
import { Camera, Send, X } from "lucide-react";
import clsx from "clsx";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { toBnDigits } from "@/lib/site";
import { localePath } from "@/i18n/config";
import Link from "@/components/link";
import { encodeCanvas, uploadLimits } from "@/lib/resize-image";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { CropDialog } from "@/features/poster/crop-dialog";
import { loadSource } from "@/features/poster/vision";
import { Avatar } from "./supporter-card";
import { SUPPORTER_LIMITS } from "./types";
import { addMyPost, blobToDataUrl, dataUrlToBlob, forgetProfile, saveProfile, type MyPost, type SavedProfile } from "./profile";

type T = Dictionary["keno"];
type CropT = Pick<Dictionary["poster"], "cropTitle" | "cropHint" | "cancel" | "smaller" | "bigger" | "rotate" | "cropDone">;

const input = "h-12 w-full rounded-xl border border-line bg-page px-3 text-[17px] outline-none focus:border-brand focus:bg-card";

/** The কেন কমল? form. No login: identity can be remembered on this phone (see profile.ts). */
export function SupporterForm({ t, crop, lang, profile, onProfile, onSent, onCancel }: {
  t: T; crop: CropT; lang: "bn" | "en"; profile: SavedProfile | null;
  onProfile: (p: SavedProfile | null) => void; onSent: (p: MyPost) => void; onCancel: () => void;
}) {
  const [name, setName] = useState(profile?.name ?? "");
  const [ward, setWard] = useState<number | null>(profile?.ward ?? null);
  const [bari, setBari] = useState(profile?.bari ?? "");
  const [village, setVillage] = useState(profile?.village ?? "");
  const [profession, setProfession] = useState(profile?.profession ?? "");
  const [photo, setPhoto] = useState<string | null>(profile?.photo ?? null); // data URL (small)
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(!!profile?.photo);
  const [remember, setRemember] = useState(true);
  const [editIdentity, setEditIdentity] = useState(!profile);
  const [cropSrc, setCropSrc] = useState<HTMLCanvasElement | null>(null);
  const token = useRef<string | null>(null); // a ref: submit() waits for it on slow connections
  const [resetKey, setResetKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const err = (code: string) => (t.errors as Record<string, string>)[code] ?? t.errors.generic;
  const n = (v: number) => (lang === "bn" ? toBnDigits(v) : String(v));

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try { setCropSrc(await loadSource(file, 1600)); } catch { setError(err("not_image")); }
  }
  async function cropped(c: HTMLCanvasElement) {
    setCropSrc(null);
    try {
      setPhoto(await blobToDataUrl(await encodeCanvas(c, uploadLimits.avatar.maxBytes)));
      setConsent(true);
    } catch { setError(err("too_large")); }
  }

  function forget() {
    if (!window.confirm(t.confirmForget)) return;
    forgetProfile(); onProfile(null);
    setName(""); setWard(null); setBari(""); setVillage(""); setProfession(""); setPhoto(null); setConsent(false);
    setEditIdentity(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim() || !message.trim()) return setError(err("invalid"));
    if (photo && !consent) return setError(err("consent_required"));
    setBusy(true);
    // The background spam check can take a while on a slow phone: wait for it instead of failing at once.
    for (let waited = 0; !token.current && waited < 20_000; waited += 200) await new Promise((done) => setTimeout(done, 200));
    if (!token.current) { setBusy(false); return setError(err("captcha")); }
    try {
      const f = new FormData();
      f.set("name", name.trim()); f.set("message", message.trim());
      if (ward) f.set("ward", String(ward));
      f.set("bari", bari.trim()); f.set("village", village.trim()); f.set("profession", profession.trim());
      if (photo) { const b = await dataUrlToBlob(photo); f.set("photo", b, b.type === "image/webp" ? "me.webp" : "me.jpg"); f.set("consent", consent ? "1" : "0"); }
      f.set("cf-turnstile-response", token.current);
      const res = await fetch("/api/supporter-posts", { method: "POST", body: f });
      const data = (await res.json().catch(() => ({}))) as { id?: number; createdAt?: number; error?: string };
      if (!res.ok || !data.id) throw new Error(data.error ?? "generic");
      const mine: MyPost = {
        id: data.id, name: name.trim(), ward, bari: bari.trim() || null, village: village.trim() || null,
        profession: profession.trim() || null, message: message.trim(), createdAt: data.createdAt ?? Math.floor(Date.now() / 1000), status: "pending",
      };
      addMyPost(mine);
      if (remember) {
        const p = { name: name.trim(), ward, bari: bari.trim(), village: village.trim(), profession: profession.trim(), photo };
        saveProfile(p); onProfile(p);
      }
      setMessage("");
      onSent(mine);
    } catch (x) {
      setError(err(x instanceof Error ? x.message : "network"));
    } finally {
      setBusy(false);
      setResetKey((k) => k + 1); // Turnstile tokens are single-use
    }
  }

  const left = SUPPORTER_LIMITS.message - message.length;
  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-card p-4 shadow-sm" aria-label={t.formTitle}>
      <div className="flex items-center justify-between">
        <h2 className="text-[19px] font-bold">{t.formTitle}</h2>
        <button type="button" onClick={onCancel} aria-label={t.cancel} className="flex size-10 items-center justify-center rounded-full bg-chip active:bg-chip-hover"><X className="size-5" /></button>
      </div>

      {!editIdentity && profile ? (
        <div className="flex items-center gap-3 rounded-xl bg-brand-soft/70 p-3">
          <Avatar name={profile.name} src={profile.photo} size={44} />
          <p className="min-w-0 flex-1 font-semibold leading-snug">{t.writingAs.replace("{name}", profile.name)}</p>
          <button type="button" onClick={() => setEditIdentity(true)} className="rounded-lg px-2 py-1.5 font-bold text-brand active:bg-card">{t.change}</button>
          <button type="button" onClick={forget} className="rounded-lg px-2 py-1.5 font-bold text-muted active:bg-card">{t.forget}</button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => fileRef.current?.click()} className="relative shrink-0 rounded-full" aria-label={photo ? t.changePhoto : t.addPhoto}>
              <Avatar name={name || "?"} src={photo} size={72} />
              <span className="absolute -right-1 -bottom-1 flex size-8 items-center justify-center rounded-full border-2 border-card bg-brand text-white"><Camera className="size-4" aria-hidden /></span>
            </button>
            <div className="min-w-0 flex-1">
              <button type="button" onClick={() => fileRef.current?.click()} className="font-bold text-brand">{photo ? t.changePhoto : t.addPhoto}</button>
              <span className="block text-[14px] text-muted">({t.optional})</span>
              {photo && <button type="button" onClick={() => { setPhoto(null); setConsent(false); }} className="text-[14px] font-semibold text-muted underline">{t.removePhoto}</button>}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} data-testid="supporter-photo" />
          </div>
          <label className="block">
            <span className="mb-1 block font-semibold">{t.name} <span className="text-flag">*</span></span>
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} required maxLength={SUPPORTER_LIMITS.name}
              placeholder={t.namePlaceholder} autoComplete="name" name="name" />
          </label>
          <fieldset>
            <legend className="mb-1 font-semibold">{t.ward} <span className="font-normal text-muted">({t.optional})</span></legend>
            <div className="grid grid-cols-9 gap-1">
              {Array.from({ length: 9 }, (_, i) => i + 1).map((w) => (
                <button key={w} type="button" onClick={() => setWard(ward === w ? null : w)} aria-pressed={ward === w}
                  className={clsx("h-11 rounded-lg font-display text-[18px] font-bold", ward === w ? "bg-brand text-white" : "bg-page text-ink active:bg-chip")}>
                  {n(w)}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block font-semibold">{t.bari} <span className="text-[13px] font-normal text-muted">({t.optional})</span></span>
              <input className={input} value={bari} onChange={(e) => setBari(e.target.value)} maxLength={SUPPORTER_LIMITS.field} placeholder={t.bariPlaceholder} name="bari" />
            </label>
            <label className="block">
              <span className="mb-1 block font-semibold">{t.village} <span className="text-[13px] font-normal text-muted">({t.optional})</span></span>
              <input className={input} value={village} onChange={(e) => setVillage(e.target.value)} maxLength={SUPPORTER_LIMITS.field} placeholder={t.villagePlaceholder} name="village" />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block font-semibold">{t.profession} <span className="text-[13px] font-normal text-muted">({t.optional})</span></span>
            <input className={input} value={profession} onChange={(e) => setProfession(e.target.value)} maxLength={SUPPORTER_LIMITS.field} placeholder={t.professionPlaceholder} name="profession" />
          </label>
        </>
      )}

      <label className="block">
        <span className="mb-1 block font-semibold">{t.message} <span className="text-flag">*</span></span>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} required maxLength={SUPPORTER_LIMITS.message} rows={5}
          placeholder={t.messagePlaceholder} name="message"
          className="w-full resize-y rounded-xl border border-line bg-page p-3 text-[17px] leading-relaxed outline-none focus:border-brand focus:bg-card" />
        {left < 200 && <span className="block text-right text-[13px] text-muted">{t.charsLeft.replace("{n}", n(left))}</span>}
      </label>

      {photo && (
        <label className="flex items-start gap-3 rounded-xl bg-gold-soft px-3 py-3 font-semibold leading-snug">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand)]" />
          {t.consent}
        </label>
      )}
      <label className="flex items-center gap-3 px-1 text-[15px]">
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-5 accent-[var(--color-brand)]" />
        {t.remember}
      </label>
      <p className="px-1 text-[14px] leading-snug text-muted">
        {t.reviewNote}{" "}
        <Link href={localePath(lang, "/privacy")} className="font-semibold text-brand underline underline-offset-2">{t.privacyLink}</Link>
      </p>

      <TurnstileWidget onToken={(v) => { token.current = v; }} lang={lang} resetKey={resetKey} />
      {error && <p role="alert" className="rounded-lg bg-[#fde8e8] px-3 py-2 font-semibold text-[#b3261e]">{error}</p>}
      <button type="submit" disabled={busy}
        className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-brand py-3 text-[18px] font-bold text-white active:bg-brand-dark disabled:opacity-60">
        <Send className="size-5" aria-hidden /> {busy ? t.sending : t.submit}
      </button>

      {cropSrc && <CropDialog src={cropSrc} t={crop} aspect={1} outMax={uploadLimits.avatar.maxSide} autoFace={false} round
        onDone={cropped} onCancel={() => setCropSrc(null)} />}
    </form>
  );
}
