import clsx from "clsx";
import { plateColors, STRIP, symbol, type PlateSpec } from "./symbols";

// The election symbol in the pages. Everything here renders nothing while site.symbol is null.
/* eslint-disable @next/next/no-img-element -- small static pictures, no resizing service */

/** Round white badge with the symbol. Size and position come from className. */
export function SymbolDisc({ className, label }: { className?: string; label?: string }) {
  if (!symbol) return null;
  return (
    <span className={clsx("flex items-center justify-center overflow-hidden rounded-full bg-white", className)}>
      <img src={symbol.artSmall} alt={label ?? ""} className="size-[74%] object-contain" />
    </span>
  );
}

/** "মোটরসাইকেল মার্কায় ভোট দিন" with the symbol large beside it: the campaign's main message. */
export function SymbolBanner({ lang, date, className }: { lang: "bn" | "en"; date?: string; className?: string }) {
  if (!symbol) return null;
  const bn = lang === "bn";
  return (
    <div data-testid="symbol-banner"
      className={clsx("flex items-stretch overflow-hidden rounded-2xl bg-gradient-to-br from-brand via-brand-dark to-[#04381a] text-left text-white shadow-sm ring-2 ring-gold", className)}>
      <span className="flex w-[40%] max-w-44 shrink-0 items-center justify-center bg-white p-2.5">
        <img src={symbol.artSmall} alt={bn ? `${symbol.bn} মার্কা` : `${symbol.en} symbol`} className="h-24 w-full object-contain" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center px-3.5 py-3">
        <span className="font-display text-[min(22px,4.7vw)] leading-tight font-extrabold whitespace-nowrap text-gold">{bn ? `${symbol.bn} মার্কায়` : symbol.en}</span>
        <span className={clsx("font-display leading-tight font-extrabold whitespace-nowrap", bn ? "text-[min(36px,8.4vw)]" : "text-[min(26px,5.7vw)]")}>{bn ? "ভোট দিন" : "Vote for Komol"}</span>
        {date && <span className="mt-0.5 text-[min(14px,3.3vw)] leading-snug font-semibold text-white/90">{date}</span>}
      </span>
    </div>
  );
}

/** The plate on a template's little preview picture (the pictures themselves are stored without a symbol). */
export function PlateOverlay({ spec, width, height, thumbRatio }: { spec: PlateSpec; width: number; height: number; thumbRatio: number }) {
  if (!symbol) return null;
  // the picture covers the thumb: a wider one (square poster) is cut equally left and right
  const shownW = Math.min(width, height * thumbRatio), cut = (width - shownW) / 2;
  const x = Math.max(spec.x - cut, width * 0.02);
  return (
    <span aria-hidden className="absolute flex flex-col overflow-hidden rounded-[3px] bg-white shadow-sm"
      style={{ left: `${(x / shownW) * 100}%`, top: `${(spec.y / height) * 100}%`, width: `${(spec.w / shownW) * 100}%`, height: `${(spec.h / height) * 100}%`,
        outline: `1px solid ${spec.edge ?? plateColors.edge}`, rotate: `${spec.rotate ?? 0}deg` }}>
      <img src={symbol.artSmall} alt="" className="min-h-0 w-full flex-1 object-contain p-px" />
      <span style={{ height: `${STRIP * 100}%`, background: spec.strip ?? plateColors.strip }} />
    </span>
  );
}

/** The round badge on a profile frame's preview picture. */
export function DiscOverlay({ cx, cy, r, edge, size }: { cx: number; cy: number; r: number; edge?: string; size: number }) {
  if (!symbol) return null;
  const pc = (n: number) => `${(n / size) * 100}%`;
  return (
    <span aria-hidden className="absolute flex items-center justify-center rounded-full bg-white shadow-sm"
      style={{ left: pc(cx - r), top: pc(cy - r), width: pc(r * 2), height: pc(r * 2), outline: `1px solid ${edge ?? plateColors.edge}` }}>
      <img src={symbol.artSmall} alt="" className="size-[74%] object-contain" />
    </span>
  );
}
