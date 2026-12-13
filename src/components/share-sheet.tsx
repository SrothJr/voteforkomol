"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Copy, Download, Link2, MessageCircle } from "lucide-react";
import clsx from "clsx";
import { FacebookIcon, WhatsAppIcon } from "./brand-icons";

export type ShareApp = "facebook" | "whatsapp" | "messenger" | "copy" | "download" | "more";
export type ShareLabels = {
  shareTo: string; facebook: string; whatsapp: string; messenger: string; copyLink: string; download?: string; more: string; cancel: string;
};

const looks: Record<ShareApp, { bg: string; icon: ReactNode }> = {
  facebook: { bg: "bg-[#1877f2] text-white", icon: <FacebookIcon className="size-8" /> },
  whatsapp: { bg: "bg-[#25d366] text-white", icon: <WhatsAppIcon className="size-8" /> },
  messenger: { bg: "bg-gradient-to-br from-[#00b2ff] to-[#a033ff] text-white", icon: <MessageCircle className="size-7" fill="currentColor" /> },
  copy: { bg: "bg-chip text-ink", icon: <Copy className="size-7" /> },
  download: { bg: "bg-brand text-white", icon: <Download className="size-7" /> },
  more: { bg: "bg-chip text-ink", icon: <Link2 className="size-7" /> },
};

/**
 * Bottom sheet with big app buttons — the same share menu everywhere on the site.
 * With no `apps` it only shows `children` and the cancel button (labels.shareTo is still its accessible name).
 * Rendered in a portal so it isn't trapped inside the blurred top bar.
 */
export function ShareSheet({ open, onClose, apps, labels, onPick, disabled, children }: {
  open: boolean; onClose: () => void; apps: ShareApp[]; labels: ShareLabels;
  onPick: (app: ShareApp) => void;
  /** the picture isn't ready yet */ disabled?: boolean; children?: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []); // eslint-disable-line react-hooks/set-state-in-effect -- portal needs the DOM

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !mounted) return null;
  const name: Record<ShareApp, string> = {
    facebook: labels.facebook, whatsapp: labels.whatsapp, messenger: labels.messenger, copy: labels.copyLink, download: labels.download ?? "", more: labels.more,
  };
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end bg-black/50" onClick={onClose} role="dialog" aria-modal="true" aria-label={labels.shareTo}>
      <div className="mx-auto max-h-[96dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-3xl bg-card p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line" />
        {children}
        {apps.length > 0 && (
          <>
            <h2 className={clsx("mb-3 text-center text-[17px] font-bold", children && "mt-4")}>{labels.shareTo}</h2>
            <div className={clsx("grid gap-2", apps.length >= 5 ? "grid-cols-5" : "grid-cols-4")}>
              {apps.map((app) => (
                <button key={app} type="button" disabled={disabled} onClick={() => onPick(app)}
                  className="flex flex-col items-center gap-1.5 rounded-xl py-2 text-[13.5px] leading-tight font-semibold active:bg-page disabled:opacity-50">
                  <span className={clsx("flex size-14 items-center justify-center rounded-full shadow-sm", looks[app].bg)}>{looks[app].icon}</span>
                  {name[app]}
                </button>
              ))}
            </div>
          </>
        )}
        <button type="button" onClick={onClose}
          className={clsx("h-12 w-full rounded-xl bg-chip text-[16px] font-bold active:bg-chip-hover", apps.length ? "mt-4" : "mt-2")}>{labels.cancel}</button>
      </div>
    </div>,
    document.body,
  );
}

export const isPhone = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
