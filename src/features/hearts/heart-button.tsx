"use client";

import { useEffect, useRef, useState } from "react";
import { Heart } from "lucide-react";
import clsx from "clsx";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { formatNumber } from "@/lib/site";
import { deviceId, readHeart, saveHeart, type HeartKind } from "./device";

/** Heart + total under a post. Reacts at once; goes back if the server couldn't save it. */
export function HeartButton({ t, lang, kind, id, hearts }: {
  t: Dictionary["hearts"]; lang: "bn" | "en"; kind: HeartKind; id: number; hearts: number;
}) {
  const [state, setState] = useState({ on: false, total: hearts });
  const [tapped, setTapped] = useState(false); // animate only after a tap, not for hearts given earlier
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);
  useEffect(() => { setState(readHeart(kind, id, hearts)); }, [kind, id, hearts]); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage is client-only

  async function toggle() {
    if (busy.current) return;
    busy.current = true;
    const before = state, on = !before.on;
    setTapped(true); setFailed(false);
    setState({ on, total: Math.max(0, before.total + (on ? 1 : -1)) });
    try {
      const res = await fetch("/api/hearts", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, id, device: deviceId(), on }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { hearts: total } = (await res.json()) as { hearts: number };
      setState({ on, total });
      saveHeart(kind, id, on, total);
    } catch {
      setState(before); setFailed(true);
    } finally { busy.current = false; }
  }

  const n = formatNumber(state.total, lang);
  return (
    <div className="flex items-center -mt-2 gap-2 px-3 pb-1">
      <button type="button" onClick={toggle} aria-pressed={state.on} aria-label={`${t.give} (${n})`} data-heart
        className={clsx("flex h-11 items-center gap-2 px-1 text-[16px] font-bold active:opacity-60", state.on ? "text-flag" : "text-muted")}>
        <Heart key={String(state.on)} className={clsx("size-6.5", state.on && "fill-current", state.on && tapped && "heart-pop")} aria-hidden />
        <span>{state.total > 0 ? n : t.give}</span>
      </button>
      {failed && <span role="status" className="text-[14px] text-muted">{t.error}</span>}
    </div>
  );
}
