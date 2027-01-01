"use client";

// Photocard designs for Komol's messages and (at the end) supporters' posts. Look: Bangladeshi news photocards (big portrait, bold centred
// headline in two colours, date row, solid footer) in the campaign's own colours — never a news outlet's branding.
// No ctx.filter here: Safari doesn't support it. After changing a design, re-export its thumbnail (template-list.ts).

import { fitText, type FitResult } from "./layout";
import { CARD_H, CARD_W, circleImage, clipLine, fitLine, loadFonts, loadImage, readFonts, ring, type Ctx, type Fonts } from "./canvas-kit";
import { drawSymbolPlate, loadSymbolArt } from "@/features/symbol/canvas";
import type { PlateSpec } from "@/features/symbol/symbols";
import type { CardStrings, KomolCard, SupporterCard } from "./compose";
import type { SupporterTemplateId, TemplateId } from "./template-list";

const W = CARD_W, H = CARD_H;
const GOLD = "#ffd02e";
const GREEN = "#0a7a35";
const GREEN_DARK = "#063a1f";
const RED = "#d5121e";
const NAVY = "#0b1f4b";

type CardFonts = Fonts & { headline: string; serif: string };
type Assets = { f: CardFonts; cutout: HTMLImageElement | null; avatar: HTMLImageElement | null; photo: HTMLImageElement | null; symbol: HTMLImageElement | null };
type Box = { x: number; y: number; w: number; h: number };
/** Draws the card; returns true when the message was cut with "…". */
type Draw = (ctx: Ctx, c: KomolCard, s: CardStrings, a: Assets) => boolean;

// ---------- fonts (downloaded only when a design needs them) ----------

const faces = {
  CardAnek: "/fonts/anek-bangla.woff2",
  CardTiro: "/fonts/tiro-bangla.woff2",
} as const;
const faceCache = new Map<string, Promise<void>>();
function loadFace(name: keyof typeof faces) {
  let p = faceCache.get(name);
  if (!p) {
    p = new FontFace(name, `url(${faces[name]}) format("woff2")`, { weight: "400 800" }).load().then((face) => { document.fonts.add(face); });
    p.catch(() => faceCache.delete(name)); // falls back to Baloo/Hind this time, tries again on the next card
    faceCache.set(name, p);
  }
  return p.catch(() => {});
}

// ---------- text ----------

const compact = (t: string) => t.replace(/\s+/g, "").length;

/** Length (without spaces) of a short opening sentence, which gets the accent colour. 0 = keep one colour. */
function leadLength(text: string) {
  const t = text.trim();
  // "." only counts after a few words: earlier it is an abbreviation or "1." (no lookbehind: old Safari can't parse it)
  const m = /[।!?\n]|\.(?=\s)/.exec(t);
  if (!m || (m[0] === "." && m.index < 12) || m.index > 110 || m.index + 1 >= t.length) return 0;
  return compact(t.slice(0, m.index + 1));
}

type QuoteStyle = { font: (size: number) => string; max: number; min?: number; lineHeight?: number };
const fitIn = (ctx: Ctx, text: string, b: Box, q: QuoteStyle) =>
  fitText(ctx, text, { font: q.font, maxW: b.w, maxH: b.h, max: q.max, min: q.min ?? 34, lineHeight: q.lineHeight ?? 1.42 });

/** First layout in which the message is comfortable to read; the last one (most room for text) when none is. */
function pickLayout<L extends { box: Box }>(ctx: Ctx, text: string, q: QuoteStyle, layouts: readonly L[]): L & { fit: FitResult } {
  for (const l of layouts.slice(0, -1)) {
    const fit = fitIn(ctx, text, l.box, q);
    if (!fit.truncated && fit.fontSize >= 46) return { ...l, fit };
  }
  const last = layouts[layouts.length - 1];
  return { ...last, fit: fitIn(ctx, text, last.box, q) };
}

/** The message, vertically centred in its box, opening sentence in the `lead` colour. */
function drawQuote(ctx: Ctx, text: string, fit: FitResult, b: Box, q: QuoteStyle, o: { color: string; lead: string; align: "left" | "center"; shadow?: string }) {
  ctx.save();
  ctx.font = q.font(fit.fontSize);
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4; }
  let left = leadLength(text);
  let y = b.y + (b.h - fit.lines.length * fit.lineHeight) / 2 + fit.lineHeight / 2;
  for (const line of fit.lines) {
    const x = o.align === "center" ? b.x + (b.w - ctx.measureText(line).width) / 2 : b.x;
    const n = compact(line);
    if (left >= n || left === 0) {
      ctx.fillStyle = left > 0 ? o.lead : o.color;
      ctx.fillText(line, x, y);
      left = Math.max(0, left - n);
    } else {
      // the opening sentence ends inside this line: split at the space after it
      let i = 0;
      for (let seen = 0; i < line.length && seen < left; i++) if (!/\s/.test(line[i])) seen++;
      const head = line.slice(0, i), tail = line.slice(i);
      ctx.fillStyle = o.lead; ctx.fillText(head, x, y);
      ctx.fillStyle = o.color; ctx.fillText(tail, x + ctx.measureText(head).width, y);
      left = 0;
    }
    y += fit.lineHeight;
  }
  ctx.restore();
}

/** One line of text, shrunk (then cut) to fit. `x` is the left edge, centre or right edge depending on `align`. */
function line(ctx: Ctx, text: string, x: number, y: number, o: {
  family: string; weight: number; max: number; min: number; w: number; color: string; align?: "left" | "center" | "right";
}) {
  fitLine(ctx, text, o.weight, o.family, o.max, o.min, o.w);
  const t = clipLine(ctx, text, o.w), tw = ctx.measureText(t).width;
  ctx.fillStyle = o.color; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText(t, o.align === "center" ? x - tw / 2 : o.align === "right" ? x - tw : x, y);
  return tw;
}

/** Rounded label ("কমলের বার্তা"). Returns its width. */
function label(ctx: Ctx, text: string, x: number, y: number, o: { family: string; bg: string; color: string; size?: number; align?: "left" | "center" }) {
  const size = o.size ?? 36, h = size * 1.75;
  ctx.font = `700 ${size}px ${o.family}`;
  const tw = ctx.measureText(text).width, w = tw + size * 1.5;
  const left = o.align === "center" ? x - w / 2 : x;
  ctx.fillStyle = o.bg;
  ctx.beginPath(); ctx.roundRect(left, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = o.color; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText(text, left + (w - tw) / 2, y + h / 2 + 2);
  return w;
}

// ---------- shapes ----------

function gradient(ctx: Ctx, b: Box, stops: [number, string][], dir: "down" | "diagonal" = "down") {
  const g = ctx.createLinearGradient(b.x, b.y, dir === "diagonal" ? b.x + b.w : b.x, b.y + b.h);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(b.x, b.y, b.w, b.h);
}

function glow(ctx: Ctx, x: number, y: number, r: number, rgb: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Sun rays from a point. */
function rays(ctx: Ctx, x: number, y: number, n: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  const step = Math.PI / n;
  for (let i = 0; i < n; i++) {
    const a = i * 2 * step;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * 2000, y + Math.sin(a) * 2000);
    ctx.lineTo(x + Math.cos(a + step) * 2000, y + Math.sin(a + step) * 2000);
    ctx.fill();
  }
  ctx.restore();
}

/** Print-style dots that shrink away from a corner. */
function halftone(ctx: Ctx, cx: number, cy: number, radius: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  const step = 26;
  for (let y = cy - radius, row = 0; y < cy + radius; y += step, row++) {
    for (let x = cx - radius + (row % 2) * (step / 2); x < cx + radius; x += step) {
      const r = 10 * (1 - Math.hypot(x - cx, y - cy) / radius);
      if (r > 0.8) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  ctx.restore();
}

/** Flowing ribbon across the card, filled down to the bottom edge. */
function wave(ctx: Ctx, y: number, rise: number, color: string | CanvasGradient) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, y + rise);
  ctx.bezierCurveTo(W * 0.3, y - rise, W * 0.62, y + rise * 1.6, W, y - rise * 0.4);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
}

function quoteMark(ctx: Ctx, x: number, y: number, size: number, color: string) {
  // Two drawn commas, so it looks the same on every phone.
  ctx.save();
  ctx.translate(x, y); ctx.scale(size / 100, size / 100);
  ctx.fillStyle = color;
  for (const dx of [0, 56]) {
    ctx.beginPath();
    ctx.moveTo(dx + 40, 0);
    ctx.bezierCurveTo(dx + 14, 8, dx, 30, dx, 56);
    ctx.arc(dx + 22, 56, 22, Math.PI, Math.PI * 3);
    ctx.bezierCurveTo(dx + 4, 40, dx + 20, 18, dx + 44, 9);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/** Komol, standing on `bottom`, centred on `cx`. `outline` = white sticker edge, `glow` = soft light around him. */
function komol(ctx: Ctx, img: HTMLImageElement | null, cx: number, bottom: number, h: number, o: { outline?: number; glow?: string } = {}) {
  if (!img) return;
  const w = (img.width / img.height) * h, x = cx - w / 2, y = bottom - h;
  if (o.outline) {
    const pad = o.outline;
    const off = document.createElement("canvas");
    off.width = Math.ceil(w); off.height = Math.ceil(h);
    const o2 = off.getContext("2d")!;
    o2.drawImage(img, 0, 0, w, h);
    o2.globalCompositeOperation = "source-in"; o2.fillStyle = "#fff"; o2.fillRect(0, 0, w, h);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      ctx.drawImage(off, x + Math.cos(a) * pad, y + Math.sin(a) * pad);
    }
  }
  ctx.save();
  ctx.shadowColor = o.glow ?? "rgba(0,0,0,0.35)"; ctx.shadowBlur = o.glow ? 60 : 28;
  ctx.drawImage(img, x, y, w, h);
  ctx.restore();
}

/** Picture covering a box; tall pictures are shown whole over a soft enlarged copy so faces aren't cut. */
function coverPhoto(ctx: Ctx, img: HTMLImageElement, b: Box) {
  const draw = (src: CanvasImageSource, iw: number, ih: number, s: number, top: number) =>
    ctx.drawImage(src, b.x + (b.w - iw * s) / 2, b.y + (b.h - ih * s) * top, iw * s, ih * s);
  const cover = Math.max(b.w / img.width, b.h / img.height), contain = Math.min(b.w / img.width, b.h / img.height);
  ctx.save();
  ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
  if (cover / contain > 1.6) {
    const tiny = document.createElement("canvas");
    tiny.width = 24; tiny.height = Math.max(1, Math.round((24 * img.height) / img.width));
    tiny.getContext("2d")!.drawImage(img, 0, 0, tiny.width, tiny.height);
    ctx.imageSmoothingQuality = "high";
    draw(tiny, tiny.width, tiny.height, Math.max(b.w / tiny.width, b.h / tiny.height) * 1.1, 0.5);
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(b.x, b.y, b.w, b.h);
    draw(img, img.width, img.height, contain, 0.5);
  } else draw(img, img.width, img.height, cover, 0.3);
  ctx.restore();
}

const kindLabel = (c: KomolCard, s: CardStrings) => (c.speech ? s.speechLabel : s.komolLabel);
const roleLine = (s: CardStrings) => `${s.role} · ${s.union}`;

/** Solid band at the bottom: vote date on the left, site address on the right. */
function footer(ctx: Ctx, s: CardStrings, f: CardFonts, o: { h: number; bg?: string; date: string; url: string }) {
  const y = H - o.h;
  if (o.bg) { ctx.fillStyle = o.bg; ctx.fillRect(0, y, W, o.h); }
  const mid = y + o.h / 2 + 2;
  line(ctx, s.voteDate, 60, mid, { family: f.display, weight: 800, max: 42, min: 28, w: 500, color: o.date });
  line(ctx, s.url, W - 60, mid, { family: f.body, weight: 600, max: 28, min: 20, w: 430, color: o.url, align: "right" });
}

const plate = (ctx: Ctx, img: HTMLImageElement | null, s: CardStrings, f: CardFonts, p: PlateSpec) =>
  drawSymbolPlate(ctx, img, { ...p, family: f.display, caption: s.symbolCaption });

// ---------- designs ----------
// `symbol` = the election symbol's picture, null while there is none: the texts then use the full width.

/** News style: big portrait fading into navy, centred two-colour headline. */
const news: Draw = (ctx, c, s, { f, cutout, symbol }) => {
  const q: QuoteStyle = { font: (n) => `700 ${n}px ${f.headline}`, max: 112, lineHeight: 1.34 };
  const L = pickLayout(ctx, c.text, q, [
    { box: { x: 70, y: 690, w: 940, h: 345 }, ph: 860, fade: 470 },
    { box: { x: 70, y: 500, w: 940, h: 535 }, ph: 640, fade: 290 },
  ]);
  gradient(ctx, { x: 0, y: 0, w: W, h: H }, [[0, "#2f7fd6"], [0.45, "#1450a3"], [1, NAVY]]);
  glow(ctx, W / 2, 300, 620, "255,255,255", 0.5);
  rays(ctx, W / 2, 320, 16, "rgba(255,255,255,0.06)");
  komol(ctx, cutout, W / 2, 40 + L.ph, L.ph, { glow: "rgba(255,255,255,0.55)" });
  gradient(ctx, { x: 0, y: L.fade, w: W, h: H - L.fade }, [[0, "rgba(8,22,56,0)"], [0.04, "rgba(8,22,56,0.04)"], [0.09, "rgba(8,22,56,0.22)"], [0.15, "rgba(8,22,56,0.58)"], [0.22, "rgba(8,22,56,0.9)"], [0.3, "#081638"], [1, "#050f29"]]);
  label(ctx, kindLabel(c, s), 50, 50, { family: f.display, bg: RED, color: "#fff" });
  drawQuote(ctx, c.text, L.fit, L.box, q, { color: "#fff", lead: GOLD, align: "center" });
  ctx.fillStyle = RED; ctx.fillRect(W / 2 - 70, 1050, 140, 6);
  line(ctx, s.candidateName, W / 2, 1122, { family: f.display, weight: 800, max: 58, min: 38, w: 900, color: GOLD, align: "center" });
  line(ctx, roleLine(s), W / 2, 1178, { family: f.body, weight: 600, max: 31, min: 20, w: symbol ? 560 : 900, color: "#dfe8fb", align: "center" });
  line(ctx, c.date, W / 2, 1223, { family: f.body, weight: 500, max: 26, min: 20, w: 600, color: "rgba(223,232,251,0.75)", align: "center" });
  plate(ctx, symbol, s, f, { x: 850, y: 1068, w: 188, h: 164 });
  footer(ctx, s, f, { h: 96, bg: GOLD, date: NAVY, url: NAVY });
  return L.fit.truncated;
};

/** Campaign green with gold ribbon, Komol bottom-right. */
const emerald: Draw = (ctx, c, s, { f, cutout, symbol }) => {
  const q: QuoteStyle = { font: (n) => `700 ${n}px ${f.display}`, max: 112, lineHeight: 1.36 };
  const L = pickLayout(ctx, c.text, q, [
    { box: { x: 80, y: 260, w: 920, h: 390 }, ph: 640 },
    { box: { x: 80, y: 240, w: 920, h: 600 }, ph: 440 },
  ]);
  gradient(ctx, { x: 0, y: 0, w: W, h: H }, [[0, "#12934a"], [0.5, "#076231"], [1, "#033a1c"]], "diagonal");
  rays(ctx, 800, 1000, 18, "rgba(255,255,255,0.045)");
  glow(ctx, 800, 1010, 520, "255,208,46", 0.5);
  halftone(ctx, W, 0, 360, "rgba(255,208,46,0.28)");
  quoteMark(ctx, 80, 80, 130, GOLD);
  label(ctx, kindLabel(c, s), 260, 96, { family: f.display, bg: "#fff", color: GREEN });
  line(ctx, c.date, 268, 192, { family: f.body, weight: 500, max: 28, min: 20, w: 600, color: "rgba(255,255,255,0.85)" });
  drawQuote(ctx, c.text, L.fit, L.box, q, { color: "#fff", lead: GOLD, align: "left", shadow: "rgba(0,30,10,0.45)" });
  komol(ctx, cutout, 810, H - 60, L.ph);
  wave(ctx, 1178, 26, RED);
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, "#ffdf5e"); g.addColorStop(1, "#f2b100");
  wave(ctx, 1196, 26, g);
  plate(ctx, symbol, s, f, { x: 800, y: 56, w: 210, h: 180 });
  const w = 490;
  line(ctx, s.candidateName, 80, 1010, { family: f.display, weight: 800, max: 66, min: 36, w, color: GOLD });
  line(ctx, s.role, 80, 1074, { family: f.body, weight: 600, max: 38, min: 26, w, color: "#fff" });
  line(ctx, s.union, 80, 1124, { family: f.body, weight: 500, max: 31, min: 22, w, color: "rgba(255,255,255,0.9)" });
  footer(ctx, s, f, { h: 110, date: GREEN_DARK, url: GREEN_DARK });
  return L.fit.truncated;
};

/** Bright yellow, Komol as a white-edged sticker: the easiest to spot in a feed. */
const sun: Draw = (ctx, c, s, { f, cutout, symbol }) => {
  const q: QuoteStyle = { font: (n) => `700 ${n}px ${f.headline}`, max: 112, lineHeight: 1.32 };
  const L = pickLayout(ctx, c.text, q, [
    { box: { x: 70, y: 190, w: 940, h: 430 }, ph: 640 },
    { box: { x: 70, y: 180, w: 940, h: 640 }, ph: 440 },
  ]);
  gradient(ctx, { x: 0, y: 0, w: W, h: H }, [[0, "#ffe23d"], [1, "#ffb800"]]);
  rays(ctx, 290, 980, 20, "rgba(255,255,255,0.28)");
  halftone(ctx, W, H - 120, 420, "rgba(213,18,30,0.22)");
  label(ctx, kindLabel(c, s), 70, 70, { family: f.display, bg: RED, color: "#fff", size: 40 });
  line(ctx, c.date, W - 70, 106, { family: f.body, weight: 600, max: 30, min: 20, w: 400, color: GREEN_DARK, align: "right" });
  drawQuote(ctx, c.text, L.fit, L.box, q, { color: "#08351d", lead: "#c00d18", align: "left" });
  komol(ctx, cutout, 290, H - 70, L.ph, { outline: 11 });
  plate(ctx, symbol, s, f, L.ph > 500 ? { x: 758, y: 752, w: 262, h: 224, edge: RED } : { x: 840, y: 832, w: 180, h: 152, edge: RED });
  // name plate
  const x = 480, w = W - x;
  ctx.fillStyle = GREEN_DARK;
  ctx.beginPath(); ctx.moveTo(x + 34, 1000); ctx.lineTo(W, 1000); ctx.lineTo(W, 1206); ctx.lineTo(x, 1206); ctx.closePath(); ctx.fill();
  ctx.fillStyle = RED;
  ctx.beginPath(); ctx.moveTo(x + 34, 1000); ctx.lineTo(x + 54, 1000); ctx.lineTo(x + 20, 1206); ctx.lineTo(x, 1206); ctx.closePath(); ctx.fill();
  const tx = x + 78, tw = w - 78 - 40;
  line(ctx, s.candidateName, tx, 1056, { family: f.display, weight: 800, max: 64, min: 36, w: tw, color: GOLD });
  line(ctx, s.role, tx, 1116, { family: f.body, weight: 600, max: 36, min: 24, w: tw, color: "#fff" });
  line(ctx, s.union, tx, 1164, { family: f.body, weight: 500, max: 31, min: 22, w: tw, color: "rgba(255,255,255,0.9)" });
  footer(ctx, s, f, { h: 100, bg: RED, date: "#fff", url: "#fff" });
  return L.fit.truncated;
};

/** Flag colours: Komol in front of the red sun, message on a white panel. */
const flag: Draw = (ctx, c, s, { f, cutout, symbol }) => {
  const q: QuoteStyle = { font: (n) => `700 ${n}px ${f.display}`, max: 112, lineHeight: 1.36 };
  const L = pickLayout(ctx, c.text, q, [
    { box: { x: 90, y: 780, w: 900, h: 400 }, top: 620 },
    { box: { x: 80, y: 610, w: 920, h: 590 }, top: 450 },
  ]);
  gradient(ctx, { x: 0, y: 0, w: W, h: H }, [[0, "#0b8f4d"], [0.5, "#006a4e"], [1, "#004c38"]]);
  const r = L.top * 0.43;
  glow(ctx, W / 2, L.top * 0.54, r * 1.7, "255,255,255", 0.28);
  ctx.fillStyle = "#f42a41";
  ctx.beginPath(); ctx.arc(W / 2, L.top * 0.54, r, 0, Math.PI * 2); ctx.fill();
  komol(ctx, cutout, W / 2, L.top + (L.top > 500 ? 260 : 200), L.top + (L.top > 500 ? 225 : 170));
  label(ctx, kindLabel(c, s), 44, 44, { family: f.display, bg: GOLD, color: GREEN_DARK });
  line(ctx, c.date, W - 48, 78, { family: f.body, weight: 600, max: 28, min: 20, w: 330, color: "#fff", align: "right" });
  plate(ctx, symbol, s, f, L.top > 500 ? { x: 822, y: 130, w: 210, h: 180 } : { x: 832, y: 122, w: 200, h: 172 });
  // white panel with the name plate on its top edge
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 30;
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.roundRect(36, L.top, W - 72, H - 130 - L.top, 36); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#f42a41";
  ctx.beginPath(); ctx.roundRect(110, L.top - 46, W - 220, 146, 28); ctx.fill();
  line(ctx, s.candidateName, W / 2, L.top + 10, { family: f.display, weight: 800, max: 62, min: 38, w: 800, color: "#fff", align: "center" });
  line(ctx, roleLine(s), W / 2, L.top + 68, { family: f.body, weight: 600, max: 30, min: 21, w: 800, color: "#fff", align: "center" });
  drawQuote(ctx, c.text, L.fit, L.box, q, { color: "#14291f", lead: "#006a4e", align: "center" });
  footer(ctx, s, f, { h: 110, date: GOLD, url: "#fff" });
  return L.fit.truncated;
};

/** Rally red with slanted light, Komol bottom-left. */
const red: Draw = (ctx, c, s, { f, cutout, symbol }) => {
  const q: QuoteStyle = { font: (n) => `700 ${n}px ${f.headline}`, max: 112, lineHeight: 1.32 };
  const L = pickLayout(ctx, c.text, q, [
    { box: { x: 80, y: 220, w: 920, h: 420 }, ph: 650 },
    { box: { x: 80, y: 210, w: 920, h: 620 }, ph: 430 },
  ]);
  gradient(ctx, { x: 0, y: 0, w: W, h: H }, [[0, "#e81c2a"], [0.55, "#b80d19"], [1, "#6d0410"]], "diagonal");
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  for (const [x, w] of [[120, 130], [420, 260], [860, 90]]) {
    ctx.beginPath(); ctx.moveTo(x + 500, 0); ctx.lineTo(x + w + 500, 0); ctx.lineTo(x + w - 300, H); ctx.lineTo(x - 300, H); ctx.fill();
  }
  halftone(ctx, 0, 0, 400, "rgba(0,0,0,0.16)");
  glow(ctx, 790, 1010, 500, "255,170,60", 0.5);
  const lw = label(ctx, kindLabel(c, s), 80, 84, { family: f.display, bg: GOLD, color: "#7a0611", size: 40 });
  // the symbol takes the corner, the date moves next to the label
  line(ctx, c.date, symbol ? 80 + lw + 26 : W - 80, 120, { family: f.body, weight: 600, max: 30, min: 20, w: symbol ? 360 : 400, color: "#fff", align: symbol ? "left" : "right" });
  plate(ctx, symbol, s, f, { x: 826, y: 40, w: 194, h: 166, strip: "#7a0611" });
  drawQuote(ctx, c.text, L.fit, L.box, q, { color: "#fff", lead: "#ffe04d", align: "left", shadow: "rgba(60,0,5,0.5)" });
  komol(ctx, cutout, 800, H - 70, L.ph);
  ctx.fillStyle = GOLD; ctx.fillRect(80, 944, 10, 190);
  const w = 440;
  line(ctx, s.candidateName, 116, 976, { family: f.display, weight: 800, max: 62, min: 36, w, color: "#ffe04d" });
  line(ctx, s.role, 116, 1046, { family: f.body, weight: 600, max: 37, min: 25, w, color: "#fff" });
  line(ctx, s.union, 116, 1102, { family: f.body, weight: 500, max: 31, min: 21, w, color: "#fff" });
  footer(ctx, s, f, { h: 104, bg: "#fff", date: "#b80d19", url: "#3b3b3b" });
  return L.fit.truncated;
};

/** Calm cream page with book-style letters, for longer or more personal messages. */
const paper: Draw = (ctx, c, s, { f, avatar, symbol }) => {
  const q: QuoteStyle = { font: (n) => `400 ${n}px ${f.serif}`, max: 112, lineHeight: 1.44 };
  const box = { x: 120, y: 300, w: 840, h: 560 };
  const fit = fitIn(ctx, c.text, box, q);
  gradient(ctx, { x: 0, y: 0, w: W, h: H }, [[0, "#fffaf0"], [1, "#f6e9cd"]]);
  glow(ctx, W / 2, 560, 700, "255,255,255", 0.8);
  ctx.strokeStyle = GREEN; ctx.lineWidth = 6; ctx.strokeRect(34, 34, W - 68, H - 68 - 96);
  ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 2; ctx.strokeRect(50, 50, W - 100, H - 100 - 96);
  quoteMark(ctx, W / 2 - 66, 100, 130, GREEN);
  line(ctx, `${kindLabel(c, s)} · ${c.date}`, W / 2, 252, { family: f.body, weight: 600, max: 32, min: 22, w: 800, color: "#8a6a10", align: "center" });
  drawQuote(ctx, c.text, fit, box, q, { color: "#1f2a22", lead: GREEN, align: "center" });
  const cx = 250, cy = 1040, d = 230, w = symbol ? 380 : 560;
  ctx.fillStyle = "#c9a227"; ctx.fillRect(120, 890, W - 240, 2);
  if (avatar) circleImage(ctx, avatar, cx, cy, d);
  ring(ctx, cx, cy, d + 12, GREEN, 8);
  line(ctx, s.candidateName, 410, 1000, { family: f.display, weight: 800, max: 66, min: 36, w, color: GREEN });
  line(ctx, s.role, 410, 1064, { family: f.body, weight: 600, max: 37, min: 24, w, color: "#1f2a22" });
  line(ctx, s.union, 410, 1114, { family: f.body, weight: 500, max: 32, min: 20, w, color: "#4c574f" });
  plate(ctx, symbol, s, f, { x: 806, y: 944, w: 190, h: 176, edge: "#c9a227", strip: GREEN });
  footer(ctx, s, f, { h: 110, bg: GREEN, date: GOLD, url: "#fff" });
  return fit.truncated;
};

/** The post's own picture on top, message below. */
const photo: Draw = (ctx, c, s, a) => {
  const { f, symbol } = a;
  if (!a.photo) return news(ctx, c, s, a); // picture failed to load
  const q: QuoteStyle = { font: (n) => `700 ${n}px ${f.headline}`, max: 112, lineHeight: 1.34 };
  const L = pickLayout(ctx, c.text, q, [
    { box: { x: 70, y: 740, w: 940, h: 320 }, ph: 690 },
    { box: { x: 70, y: 560, w: 940, h: 500 }, ph: 510 },
  ]);
  gradient(ctx, { x: 0, y: 0, w: W, h: H }, [[0, "#0a7a35"], [1, "#03361a"]]);
  coverPhoto(ctx, a.photo, { x: 0, y: 0, w: W, h: L.ph });
  ctx.fillStyle = GOLD; ctx.fillRect(0, L.ph, W, 10);
  label(ctx, kindLabel(c, s), 60, L.ph - 30, { family: f.display, bg: RED, color: "#fff" });
  drawQuote(ctx, c.text, L.fit, L.box, q, { color: "#fff", lead: GOLD, align: "center" });
  const cx = 140, cy = 1150, d = 150;
  if (a.avatar) circleImage(ctx, a.avatar, cx, cy, d);
  ring(ctx, cx, cy, d + 8, GOLD, 6);
  const dateColor = "rgba(255,255,255,0.85)";
  line(ctx, s.candidateName, 245, symbol ? 1100 : 1116, { family: f.display, weight: 800, max: 54, min: 34, w: 500, color: GOLD });
  line(ctx, roleLine(s), 245, symbol ? 1157 : 1176, { family: f.body, weight: 600, max: 31, min: 19, w: symbol ? 565 : 770, color: "#fff" });
  if (symbol) line(ctx, c.date, 245, 1204, { family: f.body, weight: 500, max: 26, min: 18, w: 565, color: dateColor });
  else line(ctx, c.date, W - 60, 1116, { family: f.body, weight: 500, max: 27, min: 18, w: 250, color: dateColor, align: "right" });
  plate(ctx, symbol, s, f, { x: 836, y: 1068, w: 190, h: 164 });
  footer(ctx, s, f, { h: 100, bg: GOLD, date: GREEN_DARK, url: GREEN_DARK });
  return L.fit.truncated;
};

const designs: Record<TemplateId, { draw: Draw; face?: keyof typeof faces }> = {
  photo: { draw: photo, face: "CardAnek" },
  news: { draw: news, face: "CardAnek" },
  emerald: { draw: emerald },
  sun: { draw: sun, face: "CardAnek" },
  flag: { draw: flag },
  red: { draw: red, face: "CardAnek" },
  paper: { draw: paper, face: "CardTiro" },
};

const opt = (src: string | null) => (src ? loadImage(src).catch(() => null) : null);
function cardFonts(): CardFonts {
  const base = readFonts();
  return { ...base, headline: `CardAnek, ${base.display}`, serif: `CardTiro, ${base.body}` };
}

export async function drawKomolCard(ctx: Ctx, c: KomolCard, s: CardStrings): Promise<boolean> {
  const f = cardFonts();
  const { draw, face } = designs[c.template];
  const [cutout, avatar, picture, symbol] = await Promise.all([
    opt("/img/komol-cutout.webp"), opt("/img/komol-avatar.webp"), opt(c.template === "photo" ? c.photo : null), loadSymbolArt(),
    loadFonts(f, c.text + s.candidateName), face && loadFace(face),
  ]);
  return draw(ctx, c, s, { f, cutout, avatar, photo: picture, symbol });
}

// ---------- supporters' posts (কেন কমল?) ----------
// Same colours and names as Komol's designs, one shared layout: the supporter's words with their own face and name right
// below, and Komol only in the campaign band at the bottom — so nobody takes the quote for Komol's.

type SupporterTheme = {
  face?: keyof typeof faces;
  quote: (f: CardFonts) => QuoteStyle;
  align: "left" | "center";
  paint: (ctx: Ctx) => void;
  label: { bg: string; color: string };
  /** "কেন কমল?" */ title: string;
  text: string; lead: string; shadow?: string;
  ring: string; name: string; meta: string;
  band: { bg: string; name: string; text: string };
  foot: { bg: string; date: string; url: string };
  outline?: number;
};
const BAND = 1066, FOOT = 96;
const bold = (family: "headline" | "display") => (f: CardFonts): QuoteStyle => ({ font: (n) => `700 ${n}px ${f[family]}`, max: 100, lineHeight: 1.35 });
const full: Box = { x: 0, y: 0, w: W, h: H };

const supporterThemes: Record<SupporterTemplateId, SupporterTheme> = {
  news: {
    face: "CardAnek", quote: bold("headline"), align: "center",
    paint: (ctx) => {
      gradient(ctx, full, [[0, "#1c62bd"], [0.5, "#0f3577"], [1, NAVY]]);
      rays(ctx, W / 2, 0, 18, "rgba(255,255,255,0.05)");
      glow(ctx, W / 2, 60, 620, "120,190,255", 0.4);
    },
    label: { bg: RED, color: "#fff" }, title: GOLD, text: "#fff", lead: GOLD,
    ring: GOLD, name: GOLD, meta: "#dfe8fb",
    band: { bg: "#050f29", name: "#fff", text: "#dfe8fb" }, foot: { bg: GOLD, date: NAVY, url: NAVY },
  },
  emerald: {
    quote: bold("display"), align: "left",
    paint: (ctx) => {
      gradient(ctx, full, [[0, "#12934a"], [0.5, "#076231"], [1, "#033a1c"]], "diagonal");
      rays(ctx, 820, 1100, 18, "rgba(255,255,255,0.045)");
      halftone(ctx, W, 0, 360, "rgba(255,208,46,0.28)");
    },
    label: { bg: "#fff", color: GREEN }, title: GOLD, text: "#fff", lead: GOLD, shadow: "rgba(0,30,10,0.45)",
    ring: GOLD, name: GOLD, meta: "#fff",
    band: { bg: GOLD, name: GREEN_DARK, text: GREEN_DARK }, foot: { bg: GREEN_DARK, date: GOLD, url: "#fff" },
  },
  sun: {
    face: "CardAnek", quote: bold("headline"), align: "left", outline: 9,
    paint: (ctx) => {
      gradient(ctx, full, [[0, "#ffe23d"], [1, "#ffb800"]]);
      rays(ctx, 820, 1100, 20, "rgba(255,255,255,0.28)");
      halftone(ctx, 0, 0, 380, "rgba(213,18,30,0.16)");
    },
    label: { bg: RED, color: "#fff" }, title: "#c00d18", text: "#08351d", lead: "#c00d18",
    ring: RED, name: "#c00d18", meta: "#08351d",
    band: { bg: GREEN_DARK, name: GOLD, text: "#fff" }, foot: { bg: RED, date: "#fff", url: "#fff" },
  },
  flag: {
    quote: bold("display"), align: "center",
    paint: (ctx) => {
      gradient(ctx, full, [[0, "#0b8f4d"], [0.5, "#006a4e"], [1, "#004c38"]]);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 30;
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.roundRect(36, 160, W - 72, BAND - 160 - 34, 36); ctx.fill();
      ctx.restore();
    },
    label: { bg: GOLD, color: GREEN_DARK }, title: "#fff", text: "#14291f", lead: "#006a4e",
    ring: "#f42a41", name: "#c4162c", meta: "#37493f",
    band: { bg: "#f42a41", name: "#fff", text: "#fff" }, foot: { bg: "#004c38", date: GOLD, url: "#fff" },
  },
  red: {
    face: "CardAnek", quote: bold("headline"), align: "left",
    paint: (ctx) => {
      gradient(ctx, full, [[0, "#e81c2a"], [0.55, "#b80d19"], [1, "#6d0410"]], "diagonal");
      halftone(ctx, 0, 0, 400, "rgba(0,0,0,0.16)");
      glow(ctx, 850, 1000, 420, "255,170,60", 0.4);
    },
    label: { bg: GOLD, color: "#7a0611" }, title: "#ffe04d", text: "#fff", lead: "#ffe04d", shadow: "rgba(60,0,5,0.5)",
    ring: GOLD, name: "#ffe04d", meta: "#fff",
    band: { bg: "#fff", name: "#b80d19", text: "#3b3b3b" }, foot: { bg: "#5a020c", date: GOLD, url: "#fff" },
  },
  paper: {
    face: "CardTiro", quote: (f) => ({ font: (n) => `400 ${n}px ${f.serif}`, max: 92, lineHeight: 1.44 }), align: "center",
    paint: (ctx) => {
      gradient(ctx, full, [[0, "#fffaf0"], [1, "#f6e9cd"]]);
      ctx.strokeStyle = GREEN; ctx.lineWidth = 6; ctx.strokeRect(30, 30, W - 60, BAND - 60);
      ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 2; ctx.strokeRect(44, 44, W - 88, BAND - 88);
    },
    label: { bg: GREEN, color: "#fff" }, title: "#8a6a10", text: "#1f2a22", lead: GREEN,
    ring: GREEN, name: GREEN, meta: "#4c574f",
    band: { bg: "#ead9ae", name: GREEN, text: "#1f2a22" }, foot: { bg: GREEN, date: GOLD, url: "#fff" },
  },
};

export async function drawSupporterCard(ctx: Ctx, c: SupporterCard, s: CardStrings): Promise<boolean> {
  const f = cardFonts(), t = supporterThemes[c.template];
  const [cutout, picture, symbol] = await Promise.all([
    opt("/img/komol-cutout.webp"), opt(c.photo), loadSymbolArt(), loadFonts(f, c.text + c.name + s.candidateName), t.face && loadFace(t.face),
  ]);
  t.paint(ctx);
  label(ctx, s.supporterLabel, 72, 70, { family: f.display, ...t.label });
  line(ctx, s.kenoTitle, W - 72, 103, { family: f.display, weight: 800, max: 50, min: 34, w: 400, color: t.title, align: "right" });

  const q = t.quote(f), box: Box = { x: 84, y: 180, w: W - 168, h: 590 };
  const fit = fitIn(ctx, c.text, box, q);
  drawQuote(ctx, c.text, fit, box, q, { color: t.text, lead: t.lead, align: t.align, shadow: t.shadow });

  // the supporter: whose words these are
  const cx = 168, cy = 906, d = 168;
  if (picture) circleImage(ctx, picture, cx, cy, d);
  else {
    ctx.fillStyle = t.ring; ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = t.ring === GOLD ? GREEN_DARK : "#fff";
    ctx.font = `800 80px ${f.display}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(Array.from(c.name.trim())[0] ?? "?", cx, cy + 5);
  }
  ring(ctx, cx, cy, d + 8, t.ring, 6);
  const tx = 280, tw = 470; // Komol's head starts further right
  line(ctx, c.name, tx, c.meta ? 880 : 908, { family: f.display, weight: 800, max: 54, min: 32, w: tw, color: t.name });
  if (c.meta) {
    const size = fitLine(ctx, c.meta, 600, f.body, 32, 27, tw);
    const metaFit = fitText(ctx, c.meta, { font: (n) => `600 ${n}px ${f.body}`, maxW: tw, maxH: 84, max: size, min: 27, lineHeight: 1.35 });
    ctx.font = `600 ${metaFit.fontSize}px ${f.body}`;
    ctx.fillStyle = t.meta; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    metaFit.lines.forEach((l, i) => ctx.fillText(l, tx, 936 + i * metaFit.lineHeight));
  }

  // campaign band, Komol standing in front of it
  ctx.fillStyle = t.band.bg; ctx.fillRect(0, BAND, W, H - BAND);
  komol(ctx, cutout, 885, H - FOOT, 440, { outline: t.outline });
  if (symbol) { // symbol first, Komol's details in three short lines beside it
    plate(ctx, symbol, s, f, { x: 60, y: BAND + 14, w: 190, h: 160 });
    const x = 276, w = 420;
    line(ctx, s.candidateName, x, 1108, { family: f.display, weight: 800, max: 56, min: 34, w, color: t.band.name });
    line(ctx, s.role, x, 1164, { family: f.body, weight: 600, max: 32, min: 21, w, color: t.band.text });
    line(ctx, s.union, x, 1210, { family: f.body, weight: 500, max: 28, min: 20, w, color: t.band.text });
  } else {
    const w = 610;
    line(ctx, s.candidateName, 72, 1128, { family: f.display, weight: 800, max: 60, min: 36, w, color: t.band.name });
    line(ctx, roleLine(s), 72, 1192, { family: f.body, weight: 600, max: 32, min: 21, w, color: t.band.text });
  }
  footer(ctx, s, f, { h: FOOT, ...t.foot });
  return fit.truncated;
}
