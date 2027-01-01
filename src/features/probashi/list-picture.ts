"use client";

// Pictures of the signature list for social media (1080×1350, 4 people each; a last one with fewer is shorter), drawn in the staff member's browser.
// Always in Bangla. Same fonts and calm look as the voter slip picture.

import { CARD_H, CARD_W as W, loadFonts, loadImage, readFonts, type Ctx, type Fonts } from "@/features/photocard/canvas-kit";
import { wrapText } from "@/features/photocard/layout";
import { imgUrl } from "@/features/komol-posts/types";
import { loadSlipFonts, text } from "@/features/voter-slip/slip-card";
import { drawSymbolPlate, loadSymbolArt } from "@/features/symbol/canvas";
import { site, toBnDigits } from "@/lib/site";
import { countryName, flagUrl } from "./countries";
import type { Signature } from "./types";

export const PER_PICTURE = 4;

const GREEN = "#0a7a35", GREEN_DARK = "#063a1f", GOLD = "#ffd02e", INK = "#10241a", MUTED = "#4c6156", PAPER = "#f3f5ef";
const M = 40, HEAD = 214, FOOT = 92, GAP = 18;
const ROW_H = (CARD_H - HEAD - FOOT - GAP * (PER_PICTURE + 1)) / PER_PICTURE;
const S = {
  title: "প্রবাস থেকে কমল ভাইয়ের পাশে",
  sub: "৬নং রাজগঞ্জ ইউনিয়নের প্রবাসীরা যা বলছেন",
  candidate: "ফয়সল ইনাম কমল", role: "চেয়ারম্যান পদপ্রার্থী",
};

export async function drawListPicture(people: Signature[]): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  const H = Math.round(CARD_H - (PER_PICTURE - people.length) * (ROW_H + GAP));
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const [own, komol, symbolArt, rows] = await Promise.all([
    loadSlipFonts(),
    loadImage("/img/komol-shirt-lg.webp").catch(() => null),
    loadSymbolArt(),
    Promise.all(people.map(async (p) => ({
      p,
      // A photo that fails to load must stop the export, not leave a gap in a picture that gets published.
      photo: p.photoId ? await loadImage(imgUrl(p.photoId)) : null,
      flag: await loadImage(flagUrl(p.country)).catch(() => null),
    }))),
  ]);
  const base = readFonts();
  const f: Fonts = own ? { display: `"SlipAnek", "SlipNoto", ${base.display}`, body: `"SlipNoto", ${base.body}` } : base;
  if (!own) await loadFonts(f, Object.values(S).join("") + people.map((p) => p.name + p.message).join(""));

  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  header(ctx, f, komol, symbolArt);
  rows.forEach((r, i) => person(ctx, f, r.p, r.photo, r.flag, HEAD + GAP + i * (ROW_H + GAP)));
  footer(ctx, f, H - FOOT);
  return canvas;
}

function header(ctx: Ctx, f: Fonts, komol: HTMLImageElement | null, symbolArt: HTMLImageElement | null) {
  const g = ctx.createLinearGradient(0, 0, W, HEAD);
  g.addColorStop(0, GREEN_DARK); g.addColorStop(1, GREEN);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HEAD);
  if (komol) { // head and shoulders, cut by the band's lower edge
    const w = 250, h = (komol.height / komol.width) * w;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, HEAD); ctx.clip();
    ctx.drawImage(komol, W - w - 24, 14, w, h);
    ctx.restore();
  }
  drawSymbolPlate(ctx, symbolArt, { x: W - 250 - 24 - 176, y: 32, w: 176, h: 150, family: f.display });
  const w = W - 2 * M - (symbolArt ? 440 : 270);
  text(ctx, S.title, M, 88, { family: f.display, weight: 800, max: 62, min: 40, w, color: "#ffffff" });
  text(ctx, S.sub, M, 150, { family: f.body, weight: 600, max: 30, min: 22, w, color: GOLD });
}

function person(ctx: Ctx, f: Fonts, p: Signature, photo: HTMLImageElement | null, flag: HTMLImageElement | null, y: number) {
  const w = W - 2 * M, pad = 22, side = ROW_H - 2 * pad;
  ctx.save();
  ctx.shadowColor = "rgba(6,58,31,0.10)"; ctx.shadowBlur = 20; ctx.shadowOffsetY = 5;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.roundRect(M, y, w, ROW_H, 28); ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath(); ctx.roundRect(M + pad, y + pad, side, side, 20); ctx.clip();
  ctx.fillStyle = "#e7f5ec"; ctx.fillRect(M + pad, y + pad, side, side);
  if (photo) {
    const k = Math.max(side / photo.width, side / photo.height);
    ctx.drawImage(photo, M + pad + (side - photo.width * k) / 2, y + pad + (side - photo.height * k) / 2, photo.width * k, photo.height * k);
  }
  ctx.restore();

  const x = M + pad + side + 28, tw = M + w - pad - x;
  // country on the right of the name line
  const country = countryName(p.country, "bn");
  ctx.font = `700 25px ${f.body}`;
  const cw = Math.min(250, ctx.measureText(country).width), fx = x + tw - cw - 50;
  if (flag) {
    ctx.save();
    ctx.beginPath(); ctx.roundRect(fx, y + 34, 38, 28, 5); ctx.clip();
    ctx.drawImage(flag, fx, y + 34, 38, 28);
    ctx.restore();
  }
  text(ctx, country, x + tw, y + 49, { family: f.body, weight: 700, max: 25, min: 18, w: 250, color: GREEN, align: "right" });
  text(ctx, p.name, x, y + 48, { family: f.body, weight: 700, max: 36, min: 24, w: fx - x - 20, color: GREEN_DARK });
  text(ctx, `${toBnDigits(p.ward)} নং ওয়ার্ড · ${p.bari}`, x, y + 90, { family: f.body, weight: 500, max: 24, min: 18, w: tw, color: MUTED });

  // comment: the largest size that shows all of it
  const top = y + 116, room = ROW_H - 116 - 16;
  let size = 29, lines: string[] = [], lineH = 0;
  for (; size >= 15; size--) {
    ctx.font = `500 ${size}px ${f.body}`;
    lines = wrapText(ctx, p.message.replace(/\s+/g, " "), tw);
    lineH = size * 1.38;
    if (lines.length * lineH <= room) break;
  }
  ctx.fillStyle = INK; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  lines.forEach((l, i) => ctx.fillText(l, x, top + lineH * (i + 0.5)));
}

function footer(ctx: Ctx, f: Fonts, y: number) {
  const mid = y + FOOT / 2 + 2;
  ctx.fillStyle = GREEN_DARK; ctx.fillRect(0, y, W, FOOT);
  text(ctx, `${S.candidate} · ${S.role}`, M, mid, { family: f.display, weight: 700, max: 31, min: 22, w: 540, color: GOLD });
  text(ctx, `${site.url.replace(/^https?:\/\//, "")}/probashi-form`, W - M, mid, { family: f.body, weight: 500, max: 23, min: 16, w: 440, color: "#ffffff", align: "right" });
}
