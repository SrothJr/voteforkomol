"use client";

// Canvas helpers shared by the photocards (supporter card in compose.ts, Komol templates in templates.ts).

export const CARD_W = 1080;
export const CARD_H = 1350;
export type Ctx = CanvasRenderingContext2D;

export type Fonts = { display: string; body: string };
export function readFonts(): Fonts {
  const s = getComputedStyle(document.documentElement);
  const hind = s.getPropertyValue("--font-hind").trim() || "sans-serif";
  const baloo = s.getPropertyValue("--font-baloo").trim() || hind;
  // BnDigits (Baloo digits subset, unicode-range ০-৯) — Hind's ১/২ are hard to read.
  return { display: `${baloo}, ${hind}`, body: `"BnDigits", ${hind}` };
}

const imgCache = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(src: string) {
  let p = imgCache.get(src);
  if (!p) {
    p = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`image ${src}`));
      img.src = src;
    });
    p.catch(() => imgCache.delete(src));
    imgCache.set(src, p);
  }
  return p;
}

export async function loadFonts(f: Fonts, sample: string) {
  const text = `${sample.slice(0, 200)} ০১২৩৪৫৬৭৮৯`;
  await Promise.all([
    document.fonts.load(`800 40px ${f.display}`, text),
    document.fonts.load(`700 40px ${f.display}`, text),
    document.fonts.load(`600 40px ${f.body}`, text),
    document.fonts.load(`500 40px ${f.body}`, text),
  ]).catch(() => {});
}


/** Set the largest font ≤ max that fits `text` into maxW. */
export function fitLine(ctx: CanvasRenderingContext2D, text: string, weight: number, family: string, max: number, min: number, maxW: number) {
  let s = max;
  for (; s > min; s -= 1) { ctx.font = `${weight} ${s}px ${family}`; if (ctx.measureText(text).width <= maxW) return s; }
  ctx.font = `${weight} ${min}px ${family}`;
  return min;
}

/** Shorten a single line with "…" if it is still too wide at the min size. */
export function clipLine(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  if (ctx.measureText(text).width <= maxW) return text;
  const chars = Array.from(text);
  while (chars.length && ctx.measureText(chars.join("") + "…").width > maxW) chars.pop();
  return chars.join("").trimEnd() + "…";
}

export function circleImage(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, cx: number, cy: number, d: number) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2); ctx.clip();
  const s = Math.max(d / img.width, d / img.height);
  ctx.drawImage(img, cx - (img.width * s) / 2, cy - (img.height * s) / 2, img.width * s, img.height * s);
  ctx.restore();
}

export function ring(ctx: CanvasRenderingContext2D, cx: number, cy: number, d: number, color: string, w: number) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = w;
  ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
