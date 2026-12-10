"use client";

import { useEffect, useRef } from "react";
import { turnstileKeyFor } from "@/lib/site";

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global { interface Window { turnstile?: TurnstileApi; __tsLoading?: Promise<void> } }

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  window.__tsLoading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { window.__tsLoading = undefined; reject(new Error("turnstile")); };
    document.head.appendChild(s);
  });
  return window.__tsLoading;
}

/**
 * Cloudflare Turnstile (free, privacy-friendly CAPTCHA). Usually no puzzle — it checks in the background.
 * Loaded only when a form is opened. `resetKey` changes → fresh token (tokens are single-use).
 */
export function TurnstileWidget({ onToken, lang, resetKey }: { onToken: (t: string | null) => void; lang: "bn" | "en"; resetKey: number }) {
  const el = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);
  const cb = useRef(onToken);
  useEffect(() => { cb.current = onToken; }, [onToken]);

  useEffect(() => {
    let alive = true;
    loadScript().then(() => {
      if (!alive || !el.current || !window.turnstile) return;
      id.current = window.turnstile.render(el.current, {
        sitekey: turnstileKeyFor(window.location.hostname),
        language: lang === "bn" ? "bn" : "en",
        appearance: "interaction-only", // invisible unless Cloudflare really needs a tap
        callback: (t: string) => cb.current(t),
        "expired-callback": () => cb.current(null),
        "error-callback": () => cb.current(null),
      });
    }).catch(() => cb.current(null));
    return () => {
      alive = false;
      if (id.current && window.turnstile) window.turnstile.remove(id.current);
      id.current = null;
    };
  }, [lang]);

  useEffect(() => {
    if (resetKey && id.current && window.turnstile) { cb.current(null); window.turnstile.reset(id.current); }
  }, [resetKey]);

  return <div ref={el} className="flex justify-center empty:hidden" />;
}
