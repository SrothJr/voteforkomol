"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Loader2, Share2 } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { localePath } from "@/i18n/config";
import { ShareSheet, type ShareApp } from "@/components/share-sheet";
import { useShareUi } from "@/components/share-image-ui";
import { track } from "@/features/stats/track";
import { canvasToBlob, nextFileName, saveBlob, shareImage } from "@/lib/share-image";
import type { VoterResult } from "./types";

type Made = { blob: Blob; url: string };

/** The voter's slip as a picture (drawn on the phone), with download and share. */
export function SlipPicture({ v, t, p, lang }: { v: VoterResult; t: Dictionary["slip"]; p: Dictionary["photocard"]; lang: "bn" | "en" }) {
  const { ui, toast, overlay } = useShareUi(p);
  const [made, setMade] = useState<Made | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    let stale = false, url = "";
    (async () => {
      try {
        const { drawSlip } = await import("./slip-card");
        const blob = await canvasToBlob(await drawSlip(v), "image/jpeg", 0.92);
        if (stale) return;
        url = URL.createObjectURL(blob);
        setMade({ blob, url }); setFailed(false);
      } catch (err) {
        console.error(err);
        if (!stale) setFailed(true);
      }
    })();
    return () => { stale = true; if (url) URL.revokeObjectURL(url); };
  }, [v, attempt]);

  const link = () => window.location.origin + localePath(lang, "/slip");
  const caption = () => `${t.shareCaption} ${link()}`;
  const fileName = () => nextFileName("voter-slip", "slipCount");

  function download() {
    if (!made) return;
    track("slip_save");
    if (saveBlob(made.blob, fileName(), ui)) toast(p.saved);
  }
  async function pick(app: ShareApp) {
    if (!made) return;
    setSheet(false);
    if (app === "download") return download();
    track("slip_share");
    await shareImage({
      app: app === "copy" ? "more" : app, blob: made.blob, fileName: fileName(), labels: p, ui, link: link(),
      text: caption(), fallbackText: caption(), savedAndCopied: p.savedAndCopied,
    });
  }
  const close = useCallback(() => setSheet(false), []);

  return (
    <section className="space-y-3" data-testid="slip-picture">
      <div className="relative mx-auto aspect-[4/5] w-full overflow-hidden rounded-2xl bg-chip shadow-md ring-1 ring-black/10" aria-busy={!made && !failed}>
        {/* eslint-disable-next-line @next/next/no-img-element -- picture made on the phone */}
        {made && <img src={made.url} alt={t.pictureAlt} className="size-full object-cover" data-slip-ready />}
        {!made && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center font-bold">
            {failed ? (
              <>
                <p>{p.error}</p>
                <button type="button" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }} className="h-11 rounded-xl bg-card px-4 shadow">{p.retry}</button>
              </>
            ) : <><Loader2 className="size-7 animate-spin" aria-hidden />{p.making}</>}
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={download} disabled={!made} data-testid="slip-download"
          className="flex h-13 items-center justify-center gap-2 rounded-xl bg-brand text-[17px] font-bold text-white active:bg-brand-dark disabled:opacity-60">
          <Download className="size-5" aria-hidden /> {t.download}
        </button>
        <button type="button" onClick={() => setSheet(true)} disabled={!made} data-testid="slip-share"
          className="flex h-13 items-center justify-center gap-2 rounded-xl bg-brand-soft text-[17px] font-bold text-brand active:opacity-80 disabled:opacity-60">
          <Share2 className="size-5" aria-hidden /> {t.share}
        </button>
      </div>
      <ShareSheet open={sheet} onClose={close} apps={["facebook", "whatsapp", "messenger", "download", "more"]} disabled={!made}
        labels={{ shareTo: p.shareTo, facebook: p.facebook, whatsapp: p.whatsapp, messenger: p.messenger, copyLink: p.moreApps, download: p.download, more: p.moreApps, cancel: p.cancel }}
        onPick={pick} />
      {overlay}
    </section>
  );
}
