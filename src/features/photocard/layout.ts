// Bangla-safe text layout for canvas: wrap on spaces (keeping "\n"), shrink the font to fit a box,
// and truncate with "…" when even the smallest size doesn't fit.

export type FitResult = { lines: string[]; fontSize: number; lineHeight: number; truncated: boolean };

const ELLIPSIS = "…";

/** Split into user-perceived characters so a Bangla conjunct (যুক্তাক্ষর) is never cut in half. */
function graphemes(s: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s), (x) => x.segment);
  }
  return Array.from(s);
}

/** Break a word that is wider than the line into pieces that fit. */
function breakWord(ctx: CanvasRenderingContext2D, word: string, maxW: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const g of graphemes(word)) {
    if (cur && ctx.measureText(cur + g).width > maxW) { out.push(cur); cur = g; }
    else cur += g;
  }
  if (cur) out.push(cur);
  return out;
}

/** Wrap text to lines no wider than maxW with the current ctx.font. Blank lines are kept (max one in a row). */
export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = [];
  const paragraphs = text.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim().split("\n");
  for (const para of paragraphs) {
    const words = para.trim().split(/[ \t ]+/).filter(Boolean);
    if (!words.length) { lines.push(""); continue; }
    let cur = "";
    for (const word of words) {
      const next = cur ? `${cur} ${word}` : word;
      if (ctx.measureText(next).width <= maxW) { cur = next; continue; }
      if (cur) lines.push(cur);
      if (ctx.measureText(word).width <= maxW) cur = word;
      else {
        const parts = breakWord(ctx, word, maxW);
        lines.push(...parts.slice(0, -1));
        cur = parts[parts.length - 1] ?? "";
      }
    }
    if (cur) lines.push(cur);
  }
  return lines;
}

/** Cut the line so that line + "…" fits in maxW (drop whole words first, then characters). */
function withEllipsis(ctx: CanvasRenderingContext2D, line: string, maxW: number): string {
  let s = line.trimEnd();
  while (s && ctx.measureText(s + ELLIPSIS).width > maxW) {
    const sp = s.lastIndexOf(" ");
    s = sp > s.length * 0.6 ? s.slice(0, sp) : graphemes(s).slice(0, -1).join("");
    s = s.trimEnd();
  }
  return s.replace(/[,;:।.\-–—]+$/, "") + ELLIPSIS;
}

/**
 * Find the biggest font size (max → min, step 2) at which the text fits in maxW × maxH.
 * `font(size)` returns the CSS font string. At `min` the text is truncated with "…" (truncated = true).
 */
export function fitText(ctx: CanvasRenderingContext2D, text: string, o: {
  font: (size: number) => string; maxW: number; maxH: number; max: number; min: number; lineHeight?: number;
}): FitResult {
  const lh = o.lineHeight ?? 1.5;
  for (let size = o.max; size >= o.min; size -= 2) {
    ctx.font = o.font(size);
    const lines = wrapText(ctx, text, o.maxW);
    if (lines.length * size * lh <= o.maxH) return { lines, fontSize: size, lineHeight: size * lh, truncated: false };
  }
  const size = o.min;
  ctx.font = o.font(size);
  const all = wrapText(ctx, text, o.maxW);
  const n = Math.max(1, Math.floor(o.maxH / (size * lh)));
  const lines = all.slice(0, n);
  while (lines.length > 1 && lines[lines.length - 1] === "") lines.pop(); // don't end on a blank line
  lines[lines.length - 1] = withEllipsis(ctx, lines[lines.length - 1], o.maxW);
  return { lines, fontSize: size, lineHeight: size * lh, truncated: true };
}
