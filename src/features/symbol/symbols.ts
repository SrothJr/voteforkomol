import { site, type SymbolId } from "@/lib/site";

/**
 * The candidate's election symbol (মার্কা). Which one is set by `site.symbol` — nothing else needs to change.
 * A symbol that isn't listed here yet: add it to SymbolId + this list, then run design/tools/symbol-art.sh and symbol-previews.mjs.
 * Better artwork for a listed one: same two scripts, and raise ART_VERSION (browsers keep /img files for 7 days).
 */
const symbols: Record<SymbolId, { bn: string; en: string }> = {
  motorcycle: { bn: "মোটরসাইকেল", en: "Motorcycle" },
  "table-clock": { bn: "টেবিল ঘড়ি", en: "Table Clock" },
  duck: { bn: "হাঁস", en: "Duck" },
};
const ART_VERSION = 1;

export type ElectionSymbol = { id: SymbolId; bn: string; en: string; art: string; artSmall: string };

/** null = no symbol yet: every place that shows it simply leaves it out. */
export const symbol: ElectionSymbol | null = site.symbol && {
  id: site.symbol,
  ...symbols[site.symbol],
  art: `/img/symbol/${site.symbol}.webp?v=${ART_VERSION}`,
  artSmall: `/img/symbol/${site.symbol}-sm.webp?v=${ART_VERSION}`,
};

/** White plate with the symbol and its name in a coloured strip, in picture pixels. */
export type PlateSpec = { x: number; y: number; w: number; h: number; rotate?: number; edge?: string; strip?: string; ink?: string; };
/** The large round medal on Komol's chest (posters, slip): r = outer radius; the name ribbon crosses its lower edge. */
export type MedalSpec = { cx: number; cy: number; r: number; edge?: string; strip?: string; ink?: string };
export const plateColors = { edge: "#f0c040", strip: "#0a5c33", ink: "#ffffff" };
/** Height of the name strip as a share of the plate. */
export const STRIP = 0.25;

/** Fills the {symbol…} marks in the dictionaries; without a symbol the sentences read as before. */
export function fillSymbol(text: string): string {
  const s = symbol;
  return text
    .replaceAll("{symbolName}", s ? `${s.bn} মার্কা` : "")
    .replaceAll("{symbolNameEn}", s ? s.en : "")
    .replaceAll("{symbolVote}", s ? `${s.bn} মার্কায় ` : "") // "কমল ভাইকে {মোটরসাইকেল মার্কায় }ভোট দিন"
    .replaceAll("{symbolVoteEn}", s ? ` (${s.en} symbol)` : "")
    .replaceAll("{symbolTitle}", s ? ` · ${s.bn} মার্কা` : "")
    .replaceAll("{symbolTitleEn}", s ? ` · ${s.en} symbol` : "")
    .replaceAll("{symbolFact}", s ? ` মার্কা: ${s.bn}।` : "")
    .replaceAll("{symbolFactEn}", s ? ` Election symbol: ${s.en}.` : "");
}
