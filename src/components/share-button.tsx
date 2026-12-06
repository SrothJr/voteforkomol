"use client";

import { Share2 } from "lucide-react";
import { useState } from "react";
import clsx from "clsx";

/** Shares the current page with the native share sheet; falls back to WhatsApp. */
export function ShareButton({ label, text, iconOnly = false, className }: { label: string; text: string; iconOnly?: boolean; className?: string }) {
  const [busy, setBusy] = useState(false);

  async function share() {
    const url = window.location.origin + window.location.pathname;
    if (navigator.share) {
      setBusy(true);
      try { await navigator.share({ title: text, text, url }); } catch { /* user cancelled */ }
      setBusy(false);
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank", "noopener");
  }

  if (iconOnly) {
    return (
      <button type="button" onClick={share} disabled={busy} aria-label={label} title={label}
        className={clsx("flex size-10 items-center justify-center rounded-full bg-chip text-ink active:bg-chip-hover", className)}>
        <Share2 className="size-5" aria-hidden />
      </button>
    );
  }
  return (
    <button type="button" onClick={share} disabled={busy}
      className={clsx("flex h-12 items-center justify-center gap-2 rounded-lg bg-chip px-4 font-semibold text-ink active:bg-chip-hover", className)}>
      <Share2 className="size-5" aria-hidden />
      {label}
    </button>
  );
}
