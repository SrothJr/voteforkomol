"use client";

import { useRef, useState } from "react";
import { Download, Loader2, Share2 } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { localePath } from "@/i18n/config";
import { site } from "@/lib/site";
import { ShareSheet, type ShareApp } from "@/components/share-sheet";
import { useShareUi } from "@/components/share-image-ui";
import { canvasToBlob, copyText, nextFileName, saveBlob, shareImage } from "@/lib/share-image";
import type { CardInput } from "./compose";

type T = Dictionary["photocard"];
type Made = { blob: Blob; truncated: boolean };

/**
 * Footer row [শেয়ার] [ডাউনলোড] under a post: makes a 1080×1350 photocard on the phone and saves / shares it.
 * If the message didn't fit on the card, the full text is copied to the clipboard so it can be pasted into the post.
 */
export function CardActions({ t, lang, candidate, card }: {
  t: T; lang: "bn" | "en"; candidate: { name: string; role: string }; card: CardInput;
}) {
  const { ui, toast, overlay } = useShareUi(t);
  const [busy, setBusy] = useState<"share" | "download" | null>(null);
  const [sheet, setSheet] = useState(false);
  const made = useRef<Made | null>(null);

  const link = () => window.location.origin + localePath(lang, card.kind === "komol" ? "/" : "/keno-komol");
  const fileName = () => card.kind === "komol"
    ? nextFileName("komol-message", "cardCountKomol")
    : nextFileName("keno-komol", "cardCountKeno");
  /** Text that goes with the picture: the full message when it was cut on the card, else a short caption. */
  const text = (truncated: boolean) => {
    if (card.kind === "komol") {
      return truncated ? `${card.text}\n\n— ${candidate.name}, ${candidate.role}\n${link()}` : `${t.komolCaption} ${link()}`;
    }
    return truncated ? `"${card.text}"\n— ${card.name}\n\n${t.supporterCaption} ${link()}` : `${t.supporterCaption} ${link()}`;
  };

  async function make(): Promise<Made> {
    if (made.current) return made.current;
    const { composeCard } = await import("./compose");
    const { canvas, truncated } = await composeCard(card, {
      candidateName: candidate.name, role: candidate.role, union: t.union, voteDate: t.voteDate,
      url: (site.url as string).replace(/^https?:\/\//, ""),
      supporterLabel: t.supporterLabel, komolLabel: t.komolLabel, speechLabel: t.speechLabel, kenoTitle: t.kenoTitle,
    });
    made.current = { blob: await canvasToBlob(canvas, "image/jpeg", 0.9), truncated };
    return made.current;
  }

  async function run(kind: "share" | "download", fn: (m: Made) => void | Promise<void>) {
    if (busy) return;
    setBusy(kind);
    try { await fn(await make()); }
    catch (err) { console.error(err); toast(t.error, 4000); }
    finally { setBusy(null); }
  }

  const download = () => run("download", (m) => {
    if (m.truncated) void copyText(text(true));
    if (saveBlob(m.blob, fileName(), ui)) toast(m.truncated ? t.savedFullText : t.saved, m.truncated ? 7000 : 2800);
  });
  // Make the card first, then open the menu: the app tap is a fresh gesture for clipboard + share.
  const openShare = () => run("share", () => setSheet(true));

  async function pick(app: ShareApp) {
    setSheet(false);
    const m = made.current;
    if (!m) return;
    const target = app === "copy" ? "more" : app;
    await shareImage({
      app: target, blob: m.blob, fileName: fileName(), labels: t, ui, link: link(),
      text: text(m.truncated), fallbackText: text(false),
      copiedNote: m.truncated ? t.fullTextCopied : undefined,
    });
  }

  const btn = "flex h-11 flex-1 items-center justify-center gap-2 rounded-lg text-[15px] font-bold text-muted active:bg-page disabled:opacity-60";
  return (
    <>
      <div className="mx-3 flex gap-1 border-t border-line py-1" data-card-actions>
        <button type="button" className={btn} onClick={openShare} disabled={!!busy} aria-busy={busy === "share"}>
          {busy === "share" ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Share2 className="size-5" aria-hidden />}
          {busy === "share" ? t.making : t.share}
        </button>
        <button type="button" className={btn} onClick={download} disabled={!!busy} aria-busy={busy === "download"}>
          {busy === "download" ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Download className="size-5" aria-hidden />}
          {busy === "download" ? t.making : t.download}
        </button>
      </div>
      <ShareSheet open={sheet} onClose={() => setSheet(false)} apps={["facebook", "whatsapp", "messenger", "more"]}
        labels={{ shareTo: t.shareTo, facebook: t.facebook, whatsapp: t.whatsapp, messenger: t.messenger, copyLink: t.moreApps, more: t.moreApps, cancel: t.cancel }}
        onPick={pick} />
      {overlay}
    </>
  );
}
