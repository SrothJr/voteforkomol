"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ImageIcon, Loader2 } from "lucide-react";
import clsx from "clsx";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { localePath } from "@/i18n/config";
import { ShareSheet, type ShareApp } from "@/components/share-sheet";
import { useShareUi } from "@/components/share-image-ui";
import { canvasToBlob, copyText, nextFileName, saveBlob, shareImage } from "@/lib/share-image";
import { cardStrings } from "./card-strings";
import { defaultTemplate, templatesFor, thumbUrl, type TemplateId } from "./template-list";

type T = Dictionary["photocard"];
type Made = { template: TemplateId; blob: Blob; url: string; truncated: boolean };

/**
 * "Share as photocard" button under a Komol message. It opens the share menu, which shows the finished card, lets people
 * switch the design, and shares or downloads exactly that picture. The card is drawn on the phone when the menu opens.
 * Long messages are cut on the card, so the full text is copied for pasting into the post.
 */
export function KomolCardShare({ t, lang, candidate, postId, text, speech, date, photo }: {
  t: T; lang: "bn" | "en"; candidate: { name: string; role: string };
  postId: number; text: string; speech: boolean; date: string; photo: string | null;
}) {
  const { ui, toast, overlay } = useShareUi(t);
  const cache = useRef(new Map<TemplateId, Made>());
  const [template, setTemplate] = useState<TemplateId>(() => defaultTemplate(postId, !!photo));
  const [card, setCard] = useState<Made | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sheet, setSheet] = useState(false);
  const { name, role } = candidate;

  useEffect(() => {
    if (!sheet) return;
    let stale = false;
    (async () => {
      try {
        let made = cache.current.get(template);
        if (!made) {
          const { composeCard } = await import("./compose");
          const { canvas, truncated } = await composeCard({ kind: "komol", text, speech, date, photo, template }, cardStrings(t, { name, role }));
          const blob = await canvasToBlob(canvas, "image/jpeg", 0.9);
          if (stale) return;
          made = { template, blob, url: URL.createObjectURL(blob), truncated };
          cache.current.set(template, made);
        }
        if (!stale) { setCard(made); setFailed(false); }
      } catch (err) {
        console.error(err);
        if (!stale) setFailed(true);
      }
    })();
    return () => { stale = true; };
  }, [sheet, template, attempt, text, speech, date, photo, t, name, role]);

  useEffect(() => {
    const made = cache.current;
    return () => { for (const m of made.values()) URL.revokeObjectURL(m.url); made.clear(); };
  }, []);

  // Only the card of the chosen design may be shared, never the previous one while a new one is being drawn.
  const ready = card?.template === template ? card : null;

  const link = () => window.location.origin + localePath(lang, "/");
  const fileName = () => nextFileName("komol-message", "cardCountKomol");
  const caption = (truncated: boolean) =>
    truncated ? `${text}\n\n— ${name}, ${role}\n${link()}` : `${t.komolCaption} ${link()}`;

  function download() {
    if (!ready) return;
    if (ready.truncated) void copyText(caption(true));
    if (saveBlob(ready.blob, fileName(), ui)) toast(ready.truncated ? t.savedFullText : t.saved, ready.truncated ? 7000 : 2800);
  }

  async function pickApp(app: ShareApp) {
    if (!ready) return;
    setSheet(false);
    if (app === "download") return download();
    await shareImage({
      app: app === "copy" ? "more" : app, blob: ready.blob, fileName: fileName(), labels: t, ui, link: link(),
      text: caption(ready.truncated), fallbackText: caption(false),
      copiedNote: ready.truncated ? t.fullTextCopied : undefined, savedAndCopied: t.savedAndCopied,
    });
  }

  const closeSheet = useCallback(() => setSheet(false), []);
  const retry = () => { setFailed(false); setAttempt((n) => n + 1); };
  const choose = (id: TemplateId) => { setFailed(false); setTemplate(id); };

  return (
    <>
      <div className="px-4 pb-4">
        <button type="button" onClick={() => setSheet(true)} data-card-share
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-soft text-[16px] font-bold text-brand active:bg-chip">
          <ImageIcon className="size-5 shrink-0" aria-hidden /> {t.shareCard}
        </button>
      </div>
      <ShareSheet open={sheet} onClose={closeSheet} apps={["facebook", "whatsapp", "messenger", "download", "more"]} disabled={!ready}
        labels={{ shareTo: t.shareTo, facebook: t.facebook, whatsapp: t.whatsapp, messenger: t.messenger, copyLink: t.moreApps, download: t.download, more: t.moreApps, cancel: t.cancel }}
        onPick={pickApp}>
        <h2 className="mb-2.5 flex items-center justify-center gap-2 text-[18px] font-bold"><ImageIcon className="size-5 text-brand" aria-hidden /> {t.sheetTitle}</h2>
        <div className="relative mx-auto aspect-[4/5] h-[min(36dvh,360px)] overflow-hidden rounded-xl bg-chip shadow-md ring-1 ring-black/10" aria-busy={!ready && !failed}>
          {/* eslint-disable-next-line @next/next/no-img-element -- blob made on the phone */}
          {card && <img src={card.url} alt={t.designs[card.template]} className="size-full object-cover" data-photocard={ready ? template : undefined} />}
          {!ready && (
            <div className={clsx("absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center font-bold", card && "bg-black/45 text-white")}>
              {failed ? (
                <>
                  <p>{t.error}</p>
                  <button type="button" onClick={retry} className="h-11 rounded-xl bg-card px-4 text-ink shadow">{t.retry}</button>
                </>
              ) : <><Loader2 className="size-7 animate-spin" aria-hidden />{t.making}</>}
            </div>
          )}
        </div>
        {ready?.truncated && <p className="mt-2 text-center text-[14px] leading-snug text-muted">{t.longTextHint}</p>}
        <div className="mt-3"><DesignPicker t={t} ids={templatesFor(!!photo)} value={template} onChange={choose} /></div>
      </ShareSheet>
      {overlay}
    </>
  );
}

/** Row of small sample cards; swipes sideways. */
function DesignPicker({ t, ids, value, onChange }: { t: T; ids: TemplateId[]; value: TemplateId; onChange: (id: TemplateId) => void }) {
  return (
    <div>
      <p className="mb-1.5 text-[14.5px] font-bold">{t.pickDesign}</p>
      <div role="group" aria-label={t.pickDesign} className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pt-1 pb-1.5 [scrollbar-width:none]">
        {ids.map((id) => {
          const on = id === value;
          return (
            <button key={id} type="button" aria-pressed={on} onClick={() => onChange(id)} data-design={id} className="w-16 shrink-0 text-center">
              <span className={clsx("relative block aspect-[4/5] overflow-hidden rounded-lg", on ? "ring-3 ring-brand" : "ring-1 ring-black/15")}>
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny static file, no resizing needed */}
                <img src={thumbUrl(id)} alt="" width={64} height={80} loading="lazy" className="size-full object-cover" />
                {on && <span className="absolute right-1 bottom-1 flex size-5 items-center justify-center rounded-full bg-brand text-white"><Check className="size-3.5" strokeWidth={3} aria-hidden /></span>}
              </span>
              <span className={clsx("mt-1 block truncate text-[13px] leading-tight", on ? "font-bold text-brand" : "font-semibold text-muted")}>{t.designs[id]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
