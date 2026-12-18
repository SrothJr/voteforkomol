"use client";

// The shareable voter slip picture (1080×1350, 4:5 — the tallest picture Facebook/Instagram show uncropped in the
// feed; fine on WhatsApp). Drawn on the phone: the voter's data never leaves it. Left: the voter's details
// (the main content), right: Komol, large, on a green panel. Always in Bangla, like the voter list itself.
// No ctx.filter (old Safari). Look/feel shared with the photocards (canvas-kit).

import { CARD_H, CARD_W, clipLine, fitLine, loadFonts, loadImage, readFonts, type Ctx, type Fonts } from "@/features/photocard/canvas-kit";
import { wrapText } from "@/features/photocard/layout";
import { site, toBnDigits } from "@/lib/site";
import type { VoterResult } from "./types";

const W = CARD_W, H = CARD_H;
const GOLD = "#ffd02e";
const GOLD_DEEP = "#e8a900";
const GREEN = "#0a7a35";
const GREEN_DARK = "#063a1f";
const INK = "#10241a";
const LABEL = "#2d6a47";
const PAPER = "#f8f6ef";

const S = {
  title: "ভোটার স্লিপ",
  election: "৬নং রাজগঞ্জ ইউনিয়ন পরিষদ নির্বাচন",
  place: "বেগমগঞ্জ, নোয়াখালী",
  voteLabel: "ভোট",
  voteDate: "২১ জানুয়ারি ২০২৭",
  voteDay: "বৃহস্পতিবার",
  serial: "ক্রমিক নং",
  male: "পুরুষ",
  female: "মহিলা",
  name: "নাম",
  father: "পিতা",
  mother: "মাতা",
  dob: "জন্ম তারিখ",
  voterNo: "ভোটার নম্বর",
  wardArea: "ওয়ার্ড • এলাকা",
  ward: "ওয়ার্ড",
  address: "ঠিকানা",
  centre: "ভোটকেন্দ্র",
  candidate: "ফয়সল ইনাম কমল",
  role: "চেয়ারম্যান পদপ্রার্থী",
  slogan1: "কমল ভাইকে চেয়ারম্যান",
  slogan2: "হিসেবে দেখতে চাই",
  source: "ভোটার তালিকা: বাংলাদেশ নির্বাচন কমিশন",
};

export type SlipInput = VoterResult & { centre?: string | null };

/** "750289629528" → "৭৫০২ ৮৯৬২ ৯৫২৮" (easier to read out and check). */
export const groupVoterNo = (n: string) => toBnDigits(n.replace(/(\d{4})(?=\d)/g, "$1 "));

export async function drawSlip(v: SlipInput): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const f = readFonts();
  const [cutout] = await Promise.all([
    loadImage("/img/komol-cutout-lg.webp").catch(() => loadImage("/img/komol-cutout.webp")).catch(() => null),
    loadFonts(f, Object.values(S).join("") + v.name + v.father + v.mother + v.address + v.area.name),
  ]);
  ctx.textBaseline = "middle";
  background(ctx);
  header(ctx, f);
  komolPanel(ctx, f, cutout);
  details(ctx, f, v);
  footer(ctx, f);
  return canvas;
}

// ---------- parts ----------

const PANEL = { x: 566, y: 222, w: W - 566, h: 870 }; // Komol's green panel (bleeds off the right edge)
const INFO_X = 56, INFO_W = 470; // left column
const FOOT_Y = 1112;

function background(ctx: Ctx) {
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  // faint diagonal lines, like security print
  ctx.save();
  ctx.strokeStyle = "rgba(10,122,53,0.05)"; ctx.lineWidth = 2;
  for (let x = -H; x < W; x += 26) { ctx.beginPath(); ctx.moveTo(x, 200); ctx.lineTo(x + H, H + 200); ctx.stroke(); }
  ctx.restore();
}

function header(ctx: Ctx, f: Fonts) {
  const h = 192;
  const g = ctx.createLinearGradient(0, 0, W, h);
  g.addColorStop(0, GREEN_DARK); g.addColorStop(1, GREEN);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, h);
  ctx.fillStyle = GOLD; ctx.fillRect(0, h, W, 8);

  text(ctx, S.title, INFO_X, 72, { family: f.display, weight: 800, max: 78, min: 56, w: 560, color: GOLD });
  text(ctx, S.election, INFO_X, 138, { family: f.body, weight: 600, max: 33, min: 24, w: 600, color: "#ffffff" });
  text(ctx, S.place, INFO_X, 174, { family: f.body, weight: 500, max: 25, min: 20, w: 600, color: "rgba(255,255,255,0.75)" });

  // vote date card
  const bw = 330, bh = 150, bx = W - bw - 40, by = 22;
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 26); ctx.fill();
  ctx.fillStyle = GREEN_DARK;
  ctx.beginPath(); ctx.roundRect(bx + 18, by + 16, 96, 40, 20); ctx.fill();
  text(ctx, S.voteLabel, bx + 66, by + 37, { family: f.display, weight: 800, max: 26, min: 20, w: 80, color: GOLD, align: "center" });
  text(ctx, S.voteDay, bx + bw - 22, by + 37, { family: f.body, weight: 600, max: 24, min: 18, w: 180, color: GREEN_DARK, align: "right" });
  text(ctx, S.voteDate, bx + bw / 2, by + 104, { family: f.display, weight: 800, max: 46, min: 32, w: bw - 36, color: GREEN_DARK, align: "center" });
}

function komolPanel(ctx: Ctx, f: Fonts, cutout: HTMLImageElement | null) {
  const p = PANEL;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w + 40, p.h, [56, 0, 0, 56]); ctx.clip();
  const g = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h);
  g.addColorStop(0, "#12a14a"); g.addColorStop(0.55, GREEN); g.addColorStop(1, GREEN_DARK);
  ctx.fillStyle = g; ctx.fillRect(p.x, p.y, p.w + 40, p.h);
  // light behind his head + rays
  const cx = p.x + p.w / 2 + 8, cy = p.y + 250;
  ctx.globalAlpha = 0.09; ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2, s = Math.PI / 36;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a - s) * 1200, cy + Math.sin(a - s) * 1200);
    ctx.lineTo(cx + Math.cos(a + s) * 1200, cy + Math.sin(a + s) * 1200);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const r = ctx.createRadialGradient(cx, cy, 0, cx, cy, 380);
  r.addColorStop(0, "rgba(255,240,170,0.55)"); r.addColorStop(1, "rgba(255,240,170,0)");
  ctx.fillStyle = r; ctx.fillRect(p.x, p.y, p.w + 40, p.h);
  // gold dots in the corner
  ctx.fillStyle = "rgba(255,208,46,0.35)";
  for (let y = p.y + 30, row = 0; y < p.y + 260; y += 28, row++) {
    for (let x = W - 30 - (row % 2) * 14; x > W - 230; x -= 28) {
      const d = 9 * (1 - Math.hypot(W - x, y - p.y) / 300);
      if (d > 1) { ctx.beginPath(); ctx.arc(x, y, d / 2 + 1, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  ctx.restore();

  // Komol, standing on the panel's bottom edge; his left arm runs off the card's right edge
  if (cutout) {
    const h = 850, w = (cutout.width / cutout.height) * h;
    const x = p.x - 6, y = p.y + p.h - h;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(p.x, p.y - 120, p.w + 40, p.h + 120, [56, 0, 0, 56]); ctx.clip(); // head may rise above the panel
    ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 8;
    ctx.drawImage(cutout, x, y, w, h);
    ctx.restore();
  }

  // name plate at the bottom of the panel, over his folded arms
  const nw = 440, nh = 118, nx = p.x + (p.w - nw) / 2 + 4, ny = p.y + p.h - nh - 26;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  const pg = ctx.createLinearGradient(nx, ny, nx, ny + nh);
  pg.addColorStop(0, GOLD); pg.addColorStop(1, GOLD_DEEP);
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.roundRect(nx, ny, nw, nh, 22); ctx.fill();
  ctx.restore();
  text(ctx, S.candidate, nx + nw / 2, ny + 46, { family: f.display, weight: 800, max: 46, min: 32, w: nw - 40, color: GREEN_DARK, align: "center" });
  text(ctx, S.role, nx + nw / 2, ny + 92, { family: f.body, weight: 700, max: 27, min: 20, w: nw - 40, color: GREEN_DARK, align: "center" });
}

type Field = { label: string; value: string; size: number; min: number; weight: number; maxLines: number; family: "display" | "body"; color?: string };

function details(ctx: Ctx, f: Fonts, v: SlipInput) {
  // serial number badge
  const top = 236;
  ctx.fillStyle = GREEN_DARK;
  ctx.beginPath(); ctx.roundRect(INFO_X, top, 300, 48, [16, 16, 0, 0]); ctx.fill();
  text(ctx, `${S.serial} (${v.gender === "male" ? S.male : S.female})`, INFO_X + 22, top + 25, { family: f.body, weight: 700, max: 27, min: 20, w: 260, color: GOLD });
  const bg = ctx.createLinearGradient(INFO_X, top + 48, INFO_X + 420, top + 48);
  bg.addColorStop(0, GOLD); bg.addColorStop(1, GOLD_DEEP);
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.moveTo(INFO_X, top + 48); ctx.lineTo(INFO_X + 420, top + 48); ctx.lineTo(INFO_X + 390, top + 150);
  ctx.lineTo(INFO_X, top + 150); ctx.closePath(); ctx.fill();
  text(ctx, toBnDigits(v.serial), INFO_X + 24, top + 102, { family: f.display, weight: 800, max: 92, min: 60, w: 340, color: GREEN_DARK });

  const [y4, m2, d2] = v.dob.split("-");
  const fields: Field[] = [
    { label: S.name, value: v.name, size: 54, min: 34, weight: 800, maxLines: 2, family: "display", color: GREEN_DARK },
    { label: S.father, value: v.father, size: 38, min: 26, weight: 600, maxLines: 2, family: "body" },
    { label: S.mother, value: v.mother, size: 38, min: 26, weight: 600, maxLines: 2, family: "body" },
    { label: S.dob, value: toBnDigits(`${d2}/${m2}/${y4}`), size: 38, min: 28, weight: 700, maxLines: 1, family: "body" },
    { label: S.voterNo, value: groupVoterNo(v.voterNo), size: 44, min: 30, weight: 800, maxLines: 1, family: "display", color: GREEN_DARK },
    { label: S.wardArea, value: `${S.ward} ${toBnDigits(v.area.ward)} • ${v.area.name}`, size: 36, min: 26, weight: 600, maxLines: 2, family: "body" },
    ...(v.centre ? [{ label: S.centre, value: v.centre, size: 34, min: 24, weight: 700, maxLines: 2, family: "body", color: GREEN_DARK } as Field] : []),
    { label: S.address, value: v.address, size: 30, min: 24, weight: 500, maxLines: 3, family: "body" },
  ];

  // white card behind the details: they are the point of the picture
  const cardTop = top + 168, cardBottom = FOOT_Y - 20;
  ctx.save();
  ctx.shadowColor = "rgba(6,58,31,0.16)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.roundRect(INFO_X - 20, cardTop, INFO_W + 34, cardBottom - cardTop, 26); ctx.fill();
  ctx.restore();

  // lay out once to measure, then spread the free space between the fields
  const startY = cardTop + 20, endY = cardBottom - 18, labelH = 34;
  const laid = fields.map((fd) => {
    const family = fd.family === "display" ? f.display : f.body;
    const lines = fitWrapped(ctx, fd.value, family, fd.weight, fd.size, fd.min, INFO_W, fd.maxLines);
    return { ...fd, family, ...lines };
  });
  // shrink the biggest texts a little while the column does not fit
  const total = () => laid.reduce((s, l) => s + labelH + l.lines.length * l.lineH, 0) + 10 * (laid.length - 1);
  for (let guard = 0; total() > endY - startY && guard < 12; guard++) {
    for (const l of laid) {
      if (l.fontSize <= l.min) continue;
      const r = fitWrapped(ctx, l.value, l.family, l.weight, l.fontSize - 2, l.min, INFO_W, l.maxLines);
      Object.assign(l, r);
    }
  }
  const used = laid.reduce((s, l) => s + labelH + l.lines.length * l.lineH, 0);
  const gap = Math.max(8, Math.min(30, (endY - startY - used) / Math.max(1, laid.length - 1)));
  let y = startY;
  for (const l of laid) {
    // label with a small gold mark
    ctx.fillStyle = GOLD_DEEP;
    ctx.beginPath(); ctx.roundRect(INFO_X, y + 7, 8, 22, 4); ctx.fill();
    text(ctx, l.label, INFO_X + 20, y + 18, { family: f.body, weight: 600, max: 25, min: 20, w: INFO_W - 20, color: LABEL });
    y += labelH;
    ctx.font = `${l.weight} ${l.fontSize}px ${l.family}`;
    ctx.fillStyle = l.color ?? INK; ctx.textAlign = "left";
    for (const ln of l.lines) { ctx.fillText(ln, INFO_X, y + l.lineH / 2); y += l.lineH; }
    y += gap;
  }
}

/** Largest size (≥ min) at which `value` wraps into ≤ maxLines; at min size the last line is cut with "…". */
function fitWrapped(ctx: Ctx, value: string, family: string, weight: number, max: number, min: number, maxW: number, maxLines: number) {
  for (let s = max; s >= min; s -= 2) {
    ctx.font = `${weight} ${s}px ${family}`;
    const lines = wrapText(ctx, value, maxW);
    // prefer one line for short fields: shrink a little before wrapping
    if (lines.length <= maxLines && (lines.length === 1 || s <= max * 0.86 || maxLines > 2)) return { lines, fontSize: s, lineH: Math.round(s * 1.32) };
  }
  ctx.font = `${weight} ${min}px ${family}`;
  const lines = wrapText(ctx, value, maxW);
  const kept = lines.slice(0, maxLines);
  if (lines.length > maxLines) kept[maxLines - 1] = clipLine(ctx, kept[maxLines - 1] + " " + lines.slice(maxLines).join(" "), maxW);
  return { lines: kept, fontSize: min, lineH: Math.round(min * 1.32) };
}

function footer(ctx: Ctx, f: Fonts) {
  const y = FOOT_Y, h = 168;
  const g = ctx.createLinearGradient(0, y, W, y + h);
  g.addColorStop(0, GREEN_DARK); g.addColorStop(0.6, GREEN); g.addColorStop(1, GREEN_DARK);
  ctx.fillStyle = g; ctx.fillRect(0, y, W, h);
  ctx.fillStyle = GOLD; ctx.fillRect(0, y, W, 6);
  text(ctx, S.slogan1, W / 2, y + 62, { family: f.display, weight: 800, max: 70, min: 48, w: W - 100, color: GOLD, align: "center" });
  text(ctx, S.slogan2, W / 2, y + 128, { family: f.display, weight: 700, max: 46, min: 32, w: W - 100, color: "#ffffff", align: "center" });
  // bottom strip: source + site
  ctx.fillStyle = "#041f11"; ctx.fillRect(0, y + h, W, H - y - h);
  const mid = y + h + (H - y - h) / 2;
  text(ctx, S.source, 40, mid, { family: f.body, weight: 600, max: 25, min: 18, w: 560, color: "rgba(255,255,255,0.82)" });
  text(ctx, site.url.replace(/^https?:\/\//, ""), W - 40, mid, { family: f.body, weight: 600, max: 25, min: 18, w: 420, color: GOLD, align: "right" });
}

/** One line, shrunk (then cut) to fit `w`. `x` = left edge / centre / right edge by `align`. */
function text(ctx: Ctx, s: string, x: number, y: number, o: { family: string; weight: number; max: number; min: number; w: number; color: string; align?: "left" | "center" | "right" }) {
  fitLine(ctx, s, o.weight, o.family, o.max, o.min, o.w);
  const t = clipLine(ctx, s, o.w), tw = ctx.measureText(t).width;
  ctx.fillStyle = o.color; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText(t, o.align === "center" ? x - tw / 2 : o.align === "right" ? x - tw : x, y);
}
