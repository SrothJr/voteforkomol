"use client";

import { useState } from "react";
import { CircleCheck, Share2 } from "lucide-react";
import clsx from "clsx";
import { ShareSheet, isPhone, type ShareApp, type ShareLabels } from "./share-sheet";

export type ShareLinkLabels = ShareLabels & { copied: string };

/** Shares the current page link: opens the site's share menu (Facebook, WhatsApp, Messenger, copy link, more). */
export function ShareButton({ label, text, labels, iconOnly = false, className }: {
  label: string; text: string; labels: ShareLinkLabels; iconOnly?: boolean; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [apps, setApps] = useState<ShareApp[]>(["facebook", "whatsapp", "copy"]);
  const [toast, setToast] = useState(false);

  function openSheet() {
    const list: ShareApp[] = ["facebook", "whatsapp"];
    if (isPhone()) list.push("messenger"); // the Messenger share link only works with the phone app
    list.push("copy");
    if (typeof navigator.share === "function") list.push("more");
    setApps(list);
    setOpen(true);
  }

  async function pick(app: ShareApp) {
    setOpen(false);
    const url = window.location.origin + window.location.pathname;
    const u = encodeURIComponent(url);
    const go = (href: string) => window.open(href, "_blank", "noopener");
    if (app === "facebook") go(`https://www.facebook.com/sharer/sharer.php?u=${u}`);
    else if (app === "whatsapp") go(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`);
    else if (app === "messenger") window.location.href = `fb-messenger://share/?link=${u}`;
    else if (app === "copy") {
      try {
        await navigator.clipboard.writeText(url);
        setToast(true);
        setTimeout(() => setToast(false), 2500);
      } catch { window.prompt(labels.copyLink, url); }
    } else {
      try { await navigator.share({ title: text, text, url }); } catch { /* cancelled */ }
    }
  }

  return (
    <>
      {iconOnly ? (
        <button type="button" onClick={openSheet} aria-label={label} title={label}
          className={clsx("flex size-10 items-center justify-center rounded-full bg-chip text-ink active:bg-chip-hover", className)}>
          <Share2 className="size-5" aria-hidden />
        </button>
      ) : (
        <button type="button" onClick={openSheet}
          className={clsx("flex h-12 items-center justify-center gap-2 rounded-xl bg-chip px-4 font-semibold text-ink active:bg-chip-hover", className)}>
          <Share2 className="size-5" aria-hidden />
          {label}
        </button>
      )}
      <ShareSheet open={open} onClose={() => setOpen(false)} apps={apps} labels={labels} onPick={pick} />
      {toast && (
        <div role="status" className="fixed inset-x-4 top-16 z-50 mx-auto w-fit rounded-2xl bg-ink px-5 py-3 font-semibold text-white shadow-lg">
          <CircleCheck className="mr-1 inline size-5 text-gold" aria-hidden /> {labels.copied}
        </div>
      )}
    </>
  );
}
