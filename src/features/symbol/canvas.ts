"use client";

// The election symbol on canvas pictures (posters, frames, photocards, slip). Always on white, like on the ballot paper.

import { drawCenteredLine } from "@/lib/canvas-text";
import { plateColors, STRIP, symbol, type PlateSpec } from "./symbols";

type Ctx = CanvasRenderingContext2D;

let art: Promise<HTMLImageElement | null> | null = null;
/** The symbol's picture; null when no symbol is set (the draw functions then do nothing). */
export function loadSymbolArt(): Promise<HTMLImageElement | null> {
  if (!symbol) return Promise.resolve(null);
  const { art: src } = symbol;
  art ??= new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => { art = null; resolve(null); }; // try again on the next picture
    img.src = src;
  });
  return art;
}

/** Whole picture, as large as fits, centred on (cx, cy). */
function contain(ctx: Ctx, img: HTMLImageElement, cx: number, cy: number, w: number, h: number) {
  const k = Math.min(w / img.width, h / img.height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, cx - (img.width * k) / 2, cy - (img.height * k) / 2, img.width * k, img.height * k);
}

/** White rounded plate, symbol inside, "<symbol> মার্কা" in the strip below it. */
export function drawSymbolPlate(ctx: Ctx, img: HTMLImageElement | null, o: PlateSpec & { family: string; weight?: number; caption?: string }) {
  if (!img || !symbol) return;
  const { w, h } = o, c = { ...plateColors, ...(o.edge && { edge: o.edge }), ...(o.strip && { strip: o.strip }), ...(o.ink && { ink: o.ink }) };
  if (o.style === "open") return drawOpenSymbol(ctx, img, o);
  const r = h * 0.13, line = Math.max(3, h * 0.024), strip = h * STRIP;
  ctx.save();
  ctx.translate(o.x + w / 2, o.y + h / 2);
  ctx.rotate(((o.rotate ?? 0) * Math.PI) / 180);
  ctx.translate(-w / 2, -h / 2);
  const shape = () => { ctx.beginPath(); ctx.roundRect(0, 0, w, h, r); };
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.32)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#fff"; shape(); ctx.fill();
  ctx.restore();
  ctx.save();
  shape(); ctx.clip();
  ctx.fillStyle = c.strip; ctx.fillRect(0, h - strip, w, strip);
  ctx.restore();
  ctx.lineWidth = line; ctx.strokeStyle = c.edge; shape(); ctx.stroke();
  const pad = h * 0.075;
  contain(ctx, img, w / 2, (h - strip) / 2, w - 2 * pad, h - strip - 2 * pad);
  drawCenteredLine(ctx, o.caption ?? `${symbol.bn} মার্কা`, o.weight ?? 800, o.family, Math.round(strip * 0.62), w - 2 * pad, c.ink, w / 2, h - strip / 2 + strip * 0.03);
  ctx.restore();
}

/** No plate: a soft white light in the scene, the symbol on it, its name under it (for bright, calm backgrounds). */
function drawOpenSymbol(ctx: Ctx, img: HTMLImageElement, o: PlateSpec & { family: string; weight?: number; caption?: string }) {
  const { x, y, w, h } = o, cx = x + w / 2, strip = h * STRIP, cy = y + (h - strip) / 2, rx = w * 0.72, ry = h * 0.52;
  ctx.save();
  ctx.save();
  ctx.translate(cx, y + h / 2); ctx.scale(rx, ry); // stays within the symbol's own height, so nothing around it is washed out
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [at, a] of [[0, 0.95], [0.4, 0.8], [0.7, 0.3], [1, 0]]) light.addColorStop(at, `rgba(255,252,240,${a})`);
  ctx.fillStyle = light; ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  contain(ctx, img, cx, cy, w, h - strip);
  drawCenteredLine(ctx, o.caption ?? `${symbol!.bn} মার্কা`, o.weight ?? 800, o.family, Math.round(strip * 0.7), w, o.ink ?? plateColors.strip, cx, y + h - strip * 0.42);
  ctx.restore();
}

/** Round white badge, for the small places (profile picture frames). */
export function drawSymbolDisc(ctx: Ctx, img: HTMLImageElement | null, o: { cx: number; cy: number; r: number; edge?: string }) {
  if (!img || !symbol) return;
  const { cx, cy, r } = o, edge = r * 0.085;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  ctx.fillStyle = o.edge ?? plateColors.edge;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(cx, cy, r - edge, 0, Math.PI * 2); ctx.fill();
  const k = discFit(img.width / img.height) * (r - edge);
  contain(ctx, img, cx, cy, k * 2, k * 2);
}
/** Half the box side, as a share of the radius, at which a picture of this shape just stays inside a circle (with a little air). */
const discFit = (ratio: number) => 0.97 / Math.hypot(Math.min(1, ratio), Math.min(1, 1 / ratio));
