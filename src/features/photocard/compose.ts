"use client";

// Quote photocards (1080×1350, 4:5 — Facebook feed size), drawn on-device on a canvas.
// Own campaign branding only: dark green + gold, Komol's photo, site address.

import { fitText } from "./layout";

export const CARD_W = 1080;
export const CARD_H = 1350;

export type CardStrings = {
  candidateName: string; role: string; union: string; voteDate: string; url: string;
  supporterLabel: string; komolLabel: string; speechLabel: string; kenoTitle: string;
};
export type CardInput =
  | { kind: "komol"; text: string; speech: boolean; date: string }
  | { kind: "supporter"; text: string; name: string; meta: string; photo: string | null };

const GOLD = "#f5c400";
const GOLD_LIGHT = "#ffe27a";
const GREEN_DARK = "#063a1f";

type Fonts = { display: string; body: string };
function readFonts(): Fonts {
  const s = getComputedStyle(document.documentElement);
  const hind = s.getPropertyValue("--font-hind").trim() || "sans-serif";
  const baloo = s.getPropertyValue("--font-baloo").trim() || hind;
  // BnDigits (Baloo digits subset, unicode-range ০-৯) — Hind's ১/২ are hard to read.
  return { display: `${baloo}, ${hind}`, body: `"BnDigits", ${hind}` };
}

const imgCache = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: string) {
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

async function loadFonts(f: Fonts, sample: string) {
  const text = `${sample.slice(0, 200)} ০১২৩৪৫৬৭৮৯`;
  await Promise.all([
    document.fonts.load(`800 40px ${f.display}`, text),
    document.fonts.load(`700 40px ${f.display}`, text),
    document.fonts.load(`600 40px ${f.body}`, text),
    document.fonts.load(`500 40px ${f.body}`, text),
  ]).catch(() => {});
}

// ---------- drawing helpers ----------

function background(ctx: CanvasRenderingContext2D) {
  const g = ctx.createLinearGradient(0, 0, CARD_W * 0.4, CARD_H);
  g.addColorStop(0, "#0f6a39");
  g.addColorStop(0.55, "#09502b");
  g.addColorStop(1, "#05351c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // warm glow top-right
  const r = ctx.createRadialGradient(CARD_W * 0.92, 80, 20, CARD_W * 0.92, 80, 720);
  r.addColorStop(0, "rgba(245,196,0,0.20)");
  r.addColorStop(1, "rgba(245,196,0,0)");
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // faint diagonal lines (texture)
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.035)";
  ctx.lineWidth = 2;
  for (let x = -CARD_H; x < CARD_W; x += 34) {
    ctx.beginPath(); ctx.moveTo(x, CARD_H); ctx.lineTo(x + CARD_H, 0); ctx.stroke();
  }
  ctx.restore();
}

function frame(ctx: CanvasRenderingContext2D, bottom: number) {
  ctx.save();
  ctx.strokeStyle = "rgba(245,196,0,0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(36, 36, CARD_W - 72, bottom - 36, 32); ctx.stroke();
  ctx.restore();
}

/** Gold pill label, returns its right edge. */
function pill(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, f: Fonts) {
  ctx.font = `700 34px ${f.display}`;
  const w = ctx.measureText(text).width + 52;
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.roundRect(x, y, w, 60, 30); ctx.fill();
  ctx.fillStyle = GREEN_DARK;
  ctx.textBaseline = "middle"; ctx.textAlign = "left";
  ctx.fillText(text, x + 26, y + 32);
  return x + w;
}

function quoteMark(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.fillStyle = "rgba(245,196,0,0.9)";
  ctx.font = `800 300px Georgia, "Times New Roman", serif`;
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
  ctx.fillText("“", x, y);
  ctx.restore();
}

/** Set the largest font ≤ max that fits `text` into maxW. */
function fitLine(ctx: CanvasRenderingContext2D, text: string, weight: number, family: string, max: number, min: number, maxW: number) {
  let s = max;
  for (; s > min; s -= 1) { ctx.font = `${weight} ${s}px ${family}`; if (ctx.measureText(text).width <= maxW) return s; }
  ctx.font = `${weight} ${min}px ${family}`;
  return min;
}

/** Shorten a single line with "…" if it is still too wide at the min size. */
function clipLine(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  if (ctx.measureText(text).width <= maxW) return text;
  const chars = Array.from(text);
  while (chars.length && ctx.measureText(chars.join("") + "…").width > maxW) chars.pop();
  return chars.join("").trimEnd() + "…";
}

function circleImage(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, cx: number, cy: number, d: number) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2); ctx.clip();
  const s = Math.max(d / img.width, d / img.height);
  ctx.drawImage(img, cx - (img.width * s) / 2, cy - (img.height * s) / 2, img.width * s, img.height * s);
  ctx.restore();
}

function ring(ctx: CanvasRenderingContext2D, cx: number, cy: number, d: number, color: string, w: number) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = w;
  ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

/** Message text, vertically centred in its box. Returns whether it had to be cut. */
function body(ctx: CanvasRenderingContext2D, text: string, box: { x: number; y: number; w: number; h: number }, f: Fonts, max: number) {
  const fit = fitText(ctx, text, { font: (s) => `600 ${s}px ${f.body}`, maxW: box.w, maxH: box.h, max, min: 34, lineHeight: 1.5 });
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  const total = fit.lines.length * fit.lineHeight;
  let y = box.y + (box.h - total) / 2 + fit.lineHeight / 2;
  for (const line of fit.lines) { ctx.fillText(line, box.x, y); y += fit.lineHeight; }
  return fit.truncated;
}

function goldStrip(ctx: CanvasRenderingContext2D, top: number) {
  const g = ctx.createLinearGradient(0, top, 0, CARD_H);
  g.addColorStop(0, "#ffd84a");
  g.addColorStop(1, "#eeb200");
  ctx.fillStyle = g;
  ctx.fillRect(0, top, CARD_W, CARD_H - top);
  ctx.fillStyle = "rgba(6,58,31,0.25)";
  ctx.fillRect(0, top, CARD_W, 4);
}

// ---------- cards ----------

function supporterCard(ctx: CanvasRenderingContext2D, c: Extract<CardInput, { kind: "supporter" }>, s: CardStrings, f: Fonts,
  photo: HTMLImageElement | null, avatar: HTMLImageElement | null) {
  const STRIP = 1100;
  background(ctx);
  frame(ctx, STRIP - 30);

  pill(ctx, s.supporterLabel, 90, 86, f);
  ctx.font = `800 42px ${f.display}`;
  ctx.fillStyle = GOLD_LIGHT; ctx.textAlign = "right"; ctx.textBaseline = "middle";
  ctx.fillText(s.kenoTitle, CARD_W - 92, 118);

  quoteMark(ctx, 70, 410);
  const truncated = body(ctx, c.text, { x: 110, y: 320, w: 860, h: 500 }, f, 62);

  // supporter
  const cx = 180, cy = 960, d = 150;
  ctx.fillStyle = GOLD; ctx.fillRect(110, 860, 160, 5);
  if (photo) circleImage(ctx, photo, cx, cy, d);
  else {
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = GREEN_DARK; ctx.font = `800 70px ${f.display}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(Array.from(c.name.trim())[0] ?? "?", cx, cy + 4);
  }
  ring(ctx, cx, cy, d + 8, GOLD, 6);
  const tx = 285, tw = CARD_W - 90 - tx;
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = GOLD_LIGHT;
  fitLine(ctx, c.name, 800, f.display, 52, 34, tw);
  ctx.fillText(clipLine(ctx, c.name, tw), tx, c.meta ? 955 : 978);
  if (c.meta) {
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    fitLine(ctx, c.meta, 500, f.body, 32, 24, tw);
    ctx.fillText(clipLine(ctx, c.meta, tw), tx, 1003);
  }

  // Komol strip
  goldStrip(ctx, STRIP);
  const kx = 150, ky = 1225, kd = 190;
  if (avatar) circleImage(ctx, avatar, kx, ky, kd);
  ring(ctx, kx, ky, kd + 10, GREEN_DARK, 8);
  const sx = 275, sw = CARD_W - 60 - sx;
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = GREEN_DARK;
  fitLine(ctx, s.candidateName, 800, f.display, 58, 36, sw);
  ctx.fillText(s.candidateName, sx, 1180);
  fitLine(ctx, `${s.role} · ${s.union}`, 600, f.body, 31, 22, sw);
  ctx.fillText(`${s.role} · ${s.union}`, sx, 1228);
  fitLine(ctx, s.voteDate, 700, f.display, 34, 24, sw);
  ctx.fillText(s.voteDate, sx, 1278);
  ctx.fillStyle = "rgba(6,58,31,0.78)";
  ctx.font = `600 26px ${f.body}`;
  ctx.fillText(s.url, sx, 1322);
  return truncated;
}

function komolCard(ctx: CanvasRenderingContext2D, c: Extract<CardInput, { kind: "komol" }>, s: CardStrings, f: Fonts, cutout: HTMLImageElement | null) {
  const STRIP = 1180;
  background(ctx);
  frame(ctx, STRIP - 30);

  const pillRight = pill(ctx, c.speech ? s.speechLabel : s.komolLabel, 90, 86, f);
  // Date in the top-right corner: shrink to the free space and place it by its measured width
  // (iOS Safari/Chrome drew it partly outside the card with textAlign "right").
  const right = CARD_W - 92, room = right - pillRight - 24;
  fitLine(ctx, c.date, 500, f.body, 30, 18, room);
  const date = clipLine(ctx, c.date, room);
  ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText(date, right - ctx.measureText(date).width, 118);

  quoteMark(ctx, 70, 410);
  const truncated = body(ctx, c.text, { x: 110, y: 320, w: 860, h: 480 }, f, 64);

  goldStrip(ctx, STRIP);

  // Komol, standing in front of the strip, bottom-right
  const ch = 540;
  let cw = 380;
  if (cutout) {
    cw = (cutout.width / cutout.height) * ch;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 30;
    ctx.drawImage(cutout, CARD_W - cw - 40, CARD_H - ch, cw, ch);
    ctx.restore();
  }
  const tx = 110, tw = CARD_W - cw - 60 - tx;
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = GOLD;
  ctx.fillRect(tx, 850, 160, 5);
  ctx.fillStyle = GOLD_LIGHT;
  fitLine(ctx, s.candidateName, 800, f.display, 64, 38, tw);
  ctx.fillText(s.candidateName, tx, 950);
  ctx.fillStyle = "#ffffff";
  fitLine(ctx, s.role, 600, f.body, 38, 26, tw);
  ctx.fillText(s.role, tx, 1012);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  fitLine(ctx, s.union, 500, f.body, 32, 22, tw);
  ctx.fillText(s.union, tx, 1062);

  ctx.fillStyle = GREEN_DARK;
  fitLine(ctx, s.voteDate, 800, f.display, 44, 26, tw);
  ctx.fillText(s.voteDate, tx, 1262);
  ctx.fillStyle = "rgba(6,58,31,0.78)";
  fitLine(ctx, s.url, 600, f.body, 28, 18, tw);
  ctx.fillText(s.url, tx, 1314);
  return truncated;
}

/** Draw a photocard. `truncated` = the message didn't fit and was cut with "…". */
export async function composeCard(input: CardInput, strings: CardStrings): Promise<{ canvas: HTMLCanvasElement; truncated: boolean }> {
  const f = readFonts();
  const opt = (src: string | null) => (src ? loadImage(src).catch(() => null) : Promise.resolve(null));
  const [, a, b] = await Promise.all([
    loadFonts(f, input.text + strings.candidateName),
    input.kind === "komol" ? opt("/img/komol-cutout.webp") : opt(input.photo),
    input.kind === "supporter" ? opt("/img/komol-avatar.webp") : Promise.resolve(null),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext("2d")!;
  const truncated = input.kind === "komol" ? komolCard(ctx, input, strings, f, a) : supporterCard(ctx, input, strings, f, a, b);
  return { canvas, truncated };
}
