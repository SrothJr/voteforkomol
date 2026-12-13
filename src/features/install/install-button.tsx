"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { CircleCheck, Copy, Download, ExternalLink } from "lucide-react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { ShareSheet } from "@/components/share-sheet";
import { copyText, inAppBrowser } from "@/lib/share-image";
import { getInstallEvent, installGuide, type InstallGuide } from "./install-prompt";

/**
 * "Put the app on your home screen". Android/desktop Chrome: opens the system install dialog.
 * iPhone and in-app browsers (Facebook, Messenger) can't do that, so they get short step-by-step instructions.
 * Hidden (CSS) when the site already runs as the installed app.
 */
export function InstallButton({ t, shareLabels, variant, homePath }: {
  t: Dictionary["install"]; shareLabels: Dictionary["share"]; variant: "card" | "footer" | "bar"; /** home page address, "/" or "/en" */ homePath: string;
}) {
  const [guide, setGuide] = useState<InstallGuide | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const close = useCallback(() => setGuide(null), []);

  useEffect(() => {
    const installed = () => { setDone(true); setGuide(null); };
    window.addEventListener("appinstalled", installed);
    return () => window.removeEventListener("appinstalled", installed);
  }, []);

  async function install() {
    setCopied(false);
    const kind = installGuide(inAppBrowser());
    if (kind === "android" || kind === "desktop") {
      setBusy(true);
      const event = await getInstallEvent(1500);
      setBusy(false);
      if (event) {
        window.__installEvent = null; // each event works once; the browser sends a new one if the user says no
        try { await event.prompt(); return; } catch { /* dialog refused: show the steps instead */ }
      }
    }
    setGuide(kind);
  }

  // Opens this site in Chrome from inside the Facebook/Messenger browser on Android.
  const openChrome = () => { window.location.href = `intent://${window.location.host}${homePath}#Intent;scheme=https;package=com.android.chrome;end`; };
  async function copyLink() {
    const url = window.location.origin + homePath;
    if (await copyText(url)) setCopied(true); else window.prompt(t.copyLink, url);
  }

  if (done) {
    return variant === "card"
      ? <p role="status" className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-soft px-3 py-3 font-bold text-brand-dark"><CircleCheck className="size-5" aria-hidden /> {t.installed}</p>
      : null;
  }

  return (
    <>
      {variant === "card" ? (
        <button type="button" onClick={install} disabled={busy} data-testid="install-card"
          className="mt-3 flex w-full items-center gap-3 rounded-xl bg-brand-soft p-2.5 text-left active:bg-chip disabled:opacity-60 [@media(display-mode:standalone)]:hidden">
          <Image src="/img/app-192.png" alt="" width={48} height={48} className="size-12 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block font-display text-[17px] leading-tight font-extrabold text-brand-dark">{t.title}</span>
            <span className="block text-[14px] leading-snug text-muted">{t.desc}</span>
          </span>
          <span className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3 text-[15px] font-bold text-white"><Download className="size-4" aria-hidden /> {t.button}</span>
        </button>
      ) : variant === "bar" ? (
        // Top bar: icon + one word, because a bare download arrow would look like "download the poster" on the poster page
        <button type="button" onClick={install} disabled={busy} data-testid="install-bar" aria-label={t.footerButton} title={t.footerButton}
          className="flex h-10 shrink-0 items-center gap-1 rounded-full bg-brand px-3 text-[15px] font-bold text-white active:bg-brand-dark disabled:opacity-60 [@media(display-mode:standalone)]:hidden">
          <Download className="size-[18px]" aria-hidden /> <span className="max-[349px]:hidden">{t.barButton}</span>
        </button>
      ) : (
        <button type="button" onClick={install} disabled={busy} data-testid="install-footer"
          className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-soft text-[17px] font-bold text-brand-dark active:bg-chip disabled:opacity-60 [@media(display-mode:standalone)]:hidden">
          <Download className="size-5" aria-hidden /> {t.footerButton}
        </button>
      )}
      <ShareSheet open={guide !== null} onClose={close} apps={[]} labels={{ ...shareLabels, shareTo: t.sheetTitle, cancel: t.close }} onPick={close}>
        {guide && (
          <div data-testid={`install-guide-${guide}`}>
            <div className="mb-4 flex items-center gap-3">
              <Image src="/img/app-192.png" alt="" width={64} height={64} className="size-16 shrink-0" />
              <h2 className="font-display text-[21px] leading-tight font-extrabold">{t.sheetTitle}</h2>
            </div>
            <ol className="mb-4 space-y-3">
              {t.steps[guide].map((step, i) => (
                <li key={step} className="flex items-start gap-3 text-[17px] leading-snug">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand font-display font-bold text-white">{t.numbers[i]}</span>
                  <span className="pt-1">{step}</span>
                </li>
              ))}
            </ol>
            {guide === "android" && <p className="mb-3 rounded-xl bg-page px-3 py-2.5 text-[15px] leading-snug text-muted">{t.already}</p>}
            {guide === "androidInApp" && (
              <button type="button" onClick={openChrome} className="mb-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[17px] font-bold text-white active:bg-brand-dark">
                <ExternalLink className="size-5" aria-hidden /> {t.openChrome}
              </button>
            )}
            {(guide === "androidInApp" || guide === "iosInApp" || guide === "desktop") && (
              <button type="button" onClick={copyLink} className="mb-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-soft text-[16px] font-bold text-brand-dark active:bg-chip">
                {copied ? <CircleCheck className="size-5" aria-hidden /> : <Copy className="size-5" aria-hidden />} {copied ? t.copied : t.copyLink}
              </button>
            )}
          </div>
        )}
      </ShareSheet>
    </>
  );
}
