"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown } from "lucide-react";
import { ShareButton, type ShareLinkLabels } from "@/components/share-button";
import { formatNumber } from "@/lib/site";
import { SignatureCard } from "./signature-card";
import { SignatureForm, type CropT, type FormT } from "./signature-form";
import type { PublicSignaturePage } from "./types";

/** /probashi-form body: the form (or the thank-you card after sending), then everyone approved so far. */
export function ProbashiApp({ t, crop, share, shareText, lang }: { t: FormT; crop: CropT; share: ShareLinkLabels; shareText: string; lang: "bn" | "en" }) {
  const [sentName, setSentName] = useState<string | null>(null);
  const [list, setList] = useState<PublicSignaturePage | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("loading");
  const top = useRef<HTMLDivElement>(null);

  const load = useCallback(async (cursor?: number) => {
    setState("loading");
    try {
      const res = await fetch(`/api/probashi-form${cursor ? `?cursor=${cursor}` : ""}`);
      if (!res.ok) throw new Error();
      const page = (await res.json()) as PublicSignaturePage;
      setList((old) => (cursor && old ? { ...page, items: [...old.items, ...page.items] } : page));
      setState("idle");
    } catch { setState("error"); }
  }, []);
  useEffect(() => { load(); }, [load]); // eslint-disable-line react-hooks/set-state-in-effect -- initial fetch

  function sent(name: string) {
    setSentName(name);
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  const n = (v: number) => formatNumber(v, lang);

  return (
    <div ref={top} className="scroll-mt-16 space-y-3 px-3">
      {sentName ? (
        <section role="status" className="rounded-2xl bg-card p-6 text-center shadow-sm">
          <CheckCircle2 className="mx-auto size-14 text-brand" aria-hidden />
          <h2 className="mt-2 font-display text-[24px] font-extrabold break-words">{t.sentTitle.replace("{name}", sentName)}</h2>
          <p className="mt-1 text-[16px] leading-snug text-muted">{t.sentBody}</p>
          <p className="mt-5 font-semibold">{t.shareAsk}</p>
          {/* ! : the shared button is grey by default */}
          <ShareButton label={t.share} text={shareText} labels={share} className="mt-2 w-full bg-brand! text-white! active:bg-brand-dark!" />
          <button type="button" onClick={() => setSentName(null)} className="mt-2 h-12 w-full rounded-xl font-bold text-brand active:bg-brand-soft">{t.another}</button>
        </section>
      ) : <SignatureForm t={t} crop={crop} lang={lang} onSent={sent} />}

      <section className="space-y-3" aria-labelledby="list-title">
        <div className="px-1 pt-3">
          <h2 id="list-title" className="font-display text-[22px] font-extrabold">{t.listTitle}</h2>
          {!!list?.total && <p className="text-[15px] text-muted">
            {lang === "bn" ? `${n(list.total)} ${t.statPeople}, ${n(list.countries)}${t.statCountries}` : `${n(list.total)} ${t.statPeople}, ${n(list.countries)} ${t.statCountries}`}
          </p>}
        </div>
        {list?.items.length === 0 && <p className="rounded-2xl bg-card p-6 text-center text-muted shadow-sm">{t.empty}</p>}
        {list?.items.map((s) => <SignatureCard key={s.id} s={s} wardN={t.wardN} lang={lang} />)}
        {state === "loading" && !list && <p className="p-4 text-center text-muted">{t.loading}</p>}
        {state === "error" && (
          <div className="rounded-2xl bg-card p-4 text-center shadow-sm">
            <p className="text-muted">{t.loadError}</p>
            <button type="button" onClick={() => load(list?.next ?? undefined)} className="mt-2 h-11 rounded-xl bg-chip px-4 font-bold">{t.retry}</button>
          </div>
        )}
        {list?.next && state !== "error" && (
          <button type="button" disabled={state === "loading"} onClick={() => load(list.next!)}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-card font-bold text-brand shadow-sm disabled:opacity-60">
            {state === "loading" ? t.loading : t.loadMore} <ChevronDown className="size-5" aria-hidden />
          </button>
        )}
      </section>
    </div>
  );
}
