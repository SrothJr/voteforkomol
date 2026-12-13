"use client";

// Photocards (1080×1350, 4:5 — Facebook feed size), drawn on-device on a canvas.
// Own campaign branding only: Komol's photo, his name, the site address.

import { fitText } from "./layout";
import { CARD_H, CARD_W, circleImage, clipLine, fitLine, loadFonts, loadImage, readFonts, ring, type Fonts } from "./canvas-kit";
import { drawKomolCard } from "./templates";
import type { TemplateId } from "./template-list";

export type CardStrings = {
  candidateName: string; role: string; union: string; voteDate: string; url: string;
  supporterLabel: string; komolLabel: string; speechLabel: string; kenoTitle: string;
};
export type KomolCard = { kind: "komol"; text: string; speech: boolean; date: string; photo: string | null; template: TemplateId };
export type SupporterCard = { kind: "supporter"; text: string; name: string; meta: string; photo: string | null };
export type CardInput = KomolCard | SupporterCard;

const GOLD = "#f5c400";
const GOLD_LIGHT = "#ffe27a";
const GREEN_DARK = "#063a1f";

// ---------- supporter card ----------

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

function supporterCard(ctx: CanvasRenderingContext2D, c: SupporterCard, s: CardStrings, f: Fonts,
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

/** Draw a photocard. `truncated` = the message didn't fit and was cut with "…". */
export async function composeCard(input: CardInput, strings: CardStrings): Promise<{ canvas: HTMLCanvasElement; truncated: boolean }> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext("2d")!;
  if (input.kind === "komol") return { canvas, truncated: await drawKomolCard(ctx, input, strings) };

  const f = readFonts();
  const [, photo, avatar] = await Promise.all([
    loadFonts(f, input.text + strings.candidateName),
    input.photo ? loadImage(input.photo).catch(() => null) : null,
    loadImage("/img/komol-avatar.webp").catch(() => null),
  ]);
  return { canvas, truncated: supporterCard(ctx, input, strings, f, photo, avatar) };
}
