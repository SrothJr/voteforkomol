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

const markOf = (lang: "bn" | "en") => (symbol ? (lang === "bn" ? `${symbol.bn} মার্কা` : `${symbol.en} symbol`) : "");

/** The campaign's main message on the home page: the symbol large on one calm surface, the sentence beside it. */
export function SymbolBanner({ lang, date, className }: { lang: "bn" | "en"; date?: string; className?: string }) {
  if (!symbol) return null;
  const bn = lang === "bn";
  return (
    <div data-testid="symbol-banner"
      className={clsx("flex items-center rounded-3xl bg-brand-soft text-left text-brand-dark", className)}>
      <div className="min-w-0 flex-1 py-5 pl-5">
        <p className="font-display font-extrabold whitespace-nowrap">
          <span className="block text-[min(20px,4.6vw)] leading-tight">{bn ? `${symbol.bn} মার্কায়` : markOf(lang)}</span>
          <span className={clsx("block leading-[1.1]", bn ? "text-[min(44px,10.5vw)]" : "text-[min(26px,6vw)]")}>{bn ? "ভোট দিন" : "Vote for Komol"}</span>
        </p>
        {date && <p className={"mt-1 text-[min(14px,3.15vw)] font-semibold whitespace-nowrap text-ink/75"}>{date}</p>}
      </div>
      <img src={symbol.art} alt={markOf(lang)} className="my-3.5 mr-3 h-28 w-[42%] max-w-52 shrink-0 object-contain" />
    </div>
  );
}

/** Footer: no box, the symbol stands on the page like the other centred lines. */
export function SymbolSignoff({ lang, className }: { lang: "bn" | "en"; className?: string }) {
  if (!symbol) return null;
  return (
    <div data-testid="symbol-signoff" className={className}>
      <img src={symbol.art} alt="" loading="lazy" className="mx-auto h-28 w-44 object-contain" />
      <p className="mt-3 font-display text-[min(23px,6vw)] leading-tight font-extrabold text-brand-dark">
        {lang === "bn" ? `${symbol.bn} মার্কায় ভোট দিন` : `Vote ${symbol.en}`}
      </p>
    </div>
  );
}

/** Top bar: the candidate's short name with the symbol's name under it, and its picture where the phone is wide enough. */
export function SymbolWordmark({ lang, name }: { lang: "bn" | "en"; name: string }) {
  if (!symbol) return <span className="truncate font-display text-[22px] max-[359px]:text-[19px] font-extrabold tracking-tight text-brand">{name}</span>;
  return (
    <>
      <span className="min-w-0 font-display leading-none whitespace-nowrap">
        <span className="block truncate text-[20px] leading-[1.1] font-extrabold tracking-tight text-brand">{name}</span>
        <span className="block truncate text-[12px] leading-[1.25] font-semibold text-ink/75">{markOf(lang)}</span>
      </span>
      <img src={symbol.artSmall} alt="" className="h-8 w-10 shrink-0 object-contain max-[411px]:hidden" />
    </>
  );
}

/** The plate on a template's little preview picture (the pictures themselves are stored without a symbol). */
export function PlateOverlay({ spec, width, height, thumbRatio }: { spec: PlateSpec; width: number; height: number; thumbRatio: number }) {
  if (!symbol) return null;
  // the picture covers the thumb: a wider one (square poster) is cut equally left and right
  const open = spec.style === "open";
  const shownW = Math.min(width, height * thumbRatio), cut = (width - shownW) / 2;
  const x = Math.max(spec.x - cut, width * 0.02);
  return (
    <span aria-hidden className={clsx("absolute flex flex-col", !open && "overflow-hidden rounded-[3px] bg-white shadow-sm")}
      style={{ left: `${(x / shownW) * 100}%`, top: `${(spec.y / height) * 100}%`, width: `${(spec.w / shownW) * 100}%`, height: `${(spec.h / height) * 100}%`,
        outline: open ? undefined : `1px solid ${spec.edge ?? plateColors.edge}`, rotate: `${spec.rotate ?? 0}deg` }}>
      <img src={symbol.artSmall} alt="" className="min-h-0 w-full flex-1 object-contain p-px" />
      <span style={{ visibility: open ? "hidden" : undefined, height: `${STRIP * 100}%`, background: spec.strip ?? plateColors.strip }} />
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
