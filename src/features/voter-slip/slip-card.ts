"use client";

// The shareable voter slip picture (1080×1350, 4:5 — the tallest picture Facebook/Instagram show uncropped in the
// feed; fine on WhatsApp). Drawn on the phone: the voter's data never leaves it. Two equal columns: the voter's
// details on a white card (the main content) and Komol, large, face centred on a green panel. Always in Bangla, like the voter list itself.
// No ctx.filter (old Safari). Look/feel shared with the photocards (canvas-kit).

import { CARD_H, CARD_W, clipLine, fitLine, loadFonts, loadImage, readFonts, type Ctx, type Fonts } from "@/features/photocard/canvas-kit";
import { wrapText } from "@/features/photocard/layout";
import { site, toBnDigits } from "@/lib/site";
import { drawSymbolMedal, loadSymbolArt } from "@/features/symbol/canvas";
import { symbol } from "@/features/symbol/symbols";
import type { VoterResult } from "./types";

const W = CARD_W, H = CARD_H;
const GOLD = "#ffd02e";
const GREEN = "#0a7a35";
const GREEN_DARK = "#063a1f";
const INK = "#10241a";
const LABEL = "#2d6a47";
const PAPER = "#f8f6ef";

const S = {
  title: "ভোটার স্লিপ",
  election: "৬নং রাজগঞ্জ ইউনিয়ন পরিষদ নির্বাচন",
  place: "বেগমগঞ্জ, নোয়াখালী",
  voteDateLabel: "ভোটের তারিখ",
  voteDate: "২১ জানুয়ারি ২০২৭",
  voteDay: "বৃহস্পতিবার",
  serial: "ক্রমিক নং",
  areaNo: "ভোটার এলাকা নং",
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
  sloganLead: "কমল ভাইকে",
  sloganRest: " চেয়ারম্যান হিসেবে দেখতে চাই",
  voteLead: "২১ তারিখ সারাদিন, কমল ভাইকে",
  source: "ভোটার তালিকা: বাংলাদেশ নির্বাচন কমিশন",
};

export type SlipInput = VoterResult & { centre?: string | null };

/** "750289629528" → "৭৫০২ ৮৯৬২ ৯৫২৮" (easier to read out and check). */
export const groupVoterNo = (n: string) => toBnDigits(n.replace(/(\d{4})(?=\d)/g, "$1 "));

// Fonts chosen for this picture: Noto Sans Bengali (the Android system Bangla font, so its letter shapes are the
// familiar ones; full ু/ূ hooks and correct conjuncts — Hind's tight নু/রু read badly) for the voter's details, and
// Anek Bangla (modern, crisp) for headings and big numbers. Both self-hosted, loaded only when a slip is made.
const FACES: [family: string, url: string, weight: string][] = [
  ["SlipNoto", "/fonts/noto-bengali-medium.woff2", "400 600"],
  ["SlipNoto", "/fonts/noto-bengali-bold.woff2", "700 900"],
  ["SlipAnek", "/fonts/anek-bangla.woff2", "100 800"],
];
let facesLoaded: Promise<boolean> | null = null;
export function loadSlipFonts(): Promise<boolean> {
  facesLoaded ??= Promise.all(FACES.map(([family, url, weight]) =>
    new FontFace(family, `url(${url}) format("woff2")`, { weight }).load().then((face) => { document.fonts.add(face); }),
  )).then(() => true, () => { facesLoaded = null; return false; }); // site fonts this time, retry next slip
  return facesLoaded;
}

export async function drawSlip(v: SlipInput): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const photo = pickPhoto();
  const [cutout, own, art] = await Promise.all([
    loadImage(photo.src).catch(() => loadImage("/img/komol-cutout.webp")).catch(() => null),
    loadSlipFonts(),
    loadSymbolArt(),
  ]);
  const siteFonts = readFonts();
  const f: Fonts = own ? { display: `"SlipAnek", "SlipNoto", ${siteFonts.display}`, body: `"SlipNoto", ${siteFonts.body}` } : siteFonts;
  if (!own) await loadFonts(f, Object.values(S).join("") + v.name + v.father + v.mother + v.address + v.area.name);
  ctx.textBaseline = "middle";
  background(ctx);
  header(ctx, f);
  komolPanel(ctx, f, cutout, photo, art);
  details(ctx, f, v);
  footer(ctx, f, art);
  return canvas;
}

// ---------- parts ----------

// Two equal columns between the header and the footer, same margins and corners: details left, Komol right.
const M = 40, GAP = 24, COL_W = (W - 2 * M - GAP) / 2; // 488
const TOP = 206, BOTTOM = 1104, R = 30;
const CARD = { x: M, y: TOP, w: COL_W, h: BOTTOM - TOP };
const PANEL = { x: M + COL_W + GAP, y: TOP, w: COL_W, h: BOTTOM - TOP };
const PAD = 34; // inside the details card
const INFO_X = CARD.x + PAD, INFO_W = CARD.w - 2 * PAD;
const FOOT_Y = 1128;

// Komol's photo on the slip. To change it: add a cut-out (transparent WebP, ~1100 px tall, from design/cutouts/)
// here and set SLIP_PHOTO. faceAt = horizontal position of his face in the picture (0–1), so the face is centred
// on the panel even when crossed arms make one side wider. For comparing, `?komol=<id>` on the page overrides it.
const PHOTOS = {
  classic: { src: "/img/komol-cutout-lg.webp", faceAt: 0.56 }, // white panjabi (content/komol-photo.png)
  shirt: { src: "/img/komol-shirt-lg.webp", faceAt: 0.52 }, // white shirt + cap (content/komol-shirt.png)
} as const;
type PhotoId = keyof typeof PHOTOS;
const SLIP_PHOTO: PhotoId = "shirt";

function pickPhoto() {
  const asked = new URLSearchParams(location.search).get("komol");
  return PHOTOS[asked && asked in PHOTOS ? (asked as PhotoId) : SLIP_PHOTO];
}

function background(ctx: Ctx) {
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
}

function header(ctx: Ctx, f: Fonts) {
  const h = 176;
  ctx.fillStyle = GREEN_DARK; ctx.fillRect(0, 0, W, h);
  // soft light from the left, so the band isn't flat
  const g = ctx.createRadialGradient(160, 0, 0, 160, 0, 700);
  g.addColorStop(0, "rgba(18,161,74,0.55)"); g.addColorStop(1, "rgba(18,161,74,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, h);

  text(ctx, S.title, M, 70, { family: f.display, weight: 800, max: 74, min: 54, w: 560, color: GOLD });
  text(ctx, `${S.election} · ${S.place}`, M, 136, { family: f.body, weight: 500, max: 28, min: 20, w: 640, color: "rgba(255,255,255,0.86)" });

  // vote date: plain text with a thin gold rule, right-aligned
  const right = W - M, ruleX = right - 300;
  ctx.fillStyle = GOLD; ctx.fillRect(ruleX, 44, 4, 92);
  text(ctx, S.voteDateLabel, right, 58, { family: f.body, weight: 600, max: 24, min: 18, w: 270, color: "rgba(255,255,255,0.7)", align: "right" });
  text(ctx, S.voteDate, right, 100, { family: f.display, weight: 800, max: 42, min: 30, w: 270, color: "#ffffff", align: "right" });
  text(ctx, S.voteDay, right, 134, { family: f.body, weight: 500, max: 22, min: 18, w: 270, color: GOLD, align: "right" });
}

function komolPanel(ctx: Ctx, f: Fonts, cutout: HTMLImageElement | null, photo: { faceAt: number }, art: HTMLImageElement | null) {
  const p = PANEL;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, p.h, R); ctx.clip();
  const g = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
  g.addColorStop(0, "#139a48"); g.addColorStop(1, GREEN_DARK);
  ctx.fillStyle = g; ctx.fillRect(p.x, p.y, p.w, p.h);
  // soft light behind his head
  const cx = p.x + p.w / 2, cy = p.y + 250;
  const r = ctx.createRadialGradient(cx, cy, 0, cx, cy, 340);
  r.addColorStop(0, "rgba(255,236,160,0.5)"); r.addColorStop(1, "rgba(255,236,160,0)");
  ctx.fillStyle = r; ctx.fillRect(p.x, p.y, p.w, p.h);
  // one large faint ring: a quiet modern accent
  ctx.strokeStyle = "rgba(255,208,46,0.22)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy + 10, 230, 0, Math.PI * 2); ctx.stroke();

  // Komol, face centred on the panel, standing on its bottom edge (the panel crops his arms)
  if (cutout) {
    const h = p.h - 64, w = (cutout.width / cutout.height) * h;
    ctx.drawImage(cutout, cx - w * photo.faceAt, p.y + p.h - h, w, h);
  }

  // name as a caption over a dark fade at the bottom of the photo
  const fadeH = 215;
  const fade = ctx.createLinearGradient(0, p.y + p.h - fadeH, 0, p.y + p.h);
  fade.addColorStop(0, "rgba(6,58,31,0)"); fade.addColorStop(0.55, "rgba(6,58,31,0.82)"); fade.addColorStop(1, "rgba(6,58,31,0.96)");
  ctx.fillStyle = fade; ctx.fillRect(p.x, p.y + p.h - fadeH, p.w, fadeH);
  ctx.restore();
  const nx = p.x + 28, nw = p.w - 56;
  text(ctx, S.role, nx, p.y + p.h - 100, { family: f.body, weight: 600, max: 27, min: 20, w: 240, color: GOLD });
  text(ctx, S.candidate, nx, p.y + p.h - 48, { family: f.display, weight: 800, max: 50, min: 34, w: nw, color: "#ffffff" });
  // the symbol, large on his left chest: the first thing the eye lands on
  drawSymbolMedal(ctx, art, { cx: p.x + p.w - 144, cy: p.y + p.h - 250, r: 136, edge: GOLD });
}

type Field = { label: string; value: string; size: number; min: number; weight: number; maxLines: number; family: "display" | "body"; color?: string };

function details(ctx: Ctx, f: Fonts, v: SlipInput) {
  const c = CARD;
  ctx.save();
  ctx.shadowColor = "rgba(6,58,31,0.12)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, R); ctx.fill();
  ctx.restore();

  // serial number: the first thing a polling agent asks for
  let y = c.y + PAD + 4;
  text(ctx, S.serial, INFO_X, y + 14, { family: f.body, weight: 600, max: 25, min: 20, w: 200, color: LABEL });
  const gender = v.gender === "male" ? S.male : S.female;
  ctx.font = `700 24px ${f.body}`;
  const pw = ctx.measureText(gender).width + 32;
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.roundRect(INFO_X + INFO_W - pw, y, pw, 38, 19); ctx.fill();
  text(ctx, gender, INFO_X + INFO_W - pw / 2, y + 20, { family: f.body, weight: 700, max: 24, min: 18, w: pw - 16, color: GREEN_DARK, align: "center" });
  text(ctx, toBnDigits(v.serial), INFO_X, y + 86, { family: f.display, weight: 800, max: 96, min: 64, w: INFO_W - 170, color: GREEN });
  // voter area number: which list book the officer opens; the serial number finds the voter in it
  text(ctx, S.areaNo, INFO_X + INFO_W, y + 70, { family: f.body, weight: 500, max: 21, min: 17, w: 170, color: LABEL, align: "right" });
  text(ctx, toBnDigits(v.area.code), INFO_X + INFO_W, y + 104, { family: f.display, weight: 700, max: 38, min: 28, w: 170, color: GREEN_DARK, align: "right" });
  y += 140;
  ctx.fillStyle = "#e6ece8"; ctx.fillRect(INFO_X, y, INFO_W, 2);

  const [y4, m2, d2] = v.dob.split("-");
  const fields: Field[] = [
    { label: S.name, value: v.name, size: 52, min: 34, weight: 800, maxLines: 2, family: "display", color: GREEN_DARK },
    { label: S.father, value: v.father, size: 36, min: 26, weight: 600, maxLines: 2, family: "body" },
    { label: S.mother, value: v.mother, size: 36, min: 26, weight: 600, maxLines: 2, family: "body" },
    { label: S.dob, value: toBnDigits(`${d2}/${m2}/${y4}`), size: 36, min: 28, weight: 700, maxLines: 1, family: "body" },
    { label: S.voterNo, value: groupVoterNo(v.voterNo), size: 42, min: 30, weight: 800, maxLines: 1, family: "display", color: GREEN_DARK },
    { label: S.wardArea, value: `${S.ward} ${toBnDigits(v.area.ward)} • ${v.area.name}`, size: 34, min: 26, weight: 600, maxLines: 2, family: "body" },
    ...(v.centre ? [{ label: S.centre, value: v.centre, size: 32, min: 24, weight: 700, maxLines: 2, family: "body", color: GREEN_DARK } as Field] : []),
    { label: S.address, value: v.address, size: 28, min: 22, weight: 500, maxLines: 3, family: "body" },
  ];

  // lay out, shrink while the card is too short, then spread the free space between the fields
  const startY = y + 26, endY = c.y + c.h - PAD + 6, labelH = 32;
  const laid = fields.map((fd) => {
    const family = fd.family === "display" ? f.display : f.body;
    return { ...fd, family, ...fitWrapped(ctx, fd.value, family, fd.weight, fd.size, fd.min, INFO_W, fd.maxLines) };
  });
  const total = () => laid.reduce((s, l) => s + labelH + l.lines.length * l.lineH, 0) + 8 * (laid.length - 1);
  for (let guard = 0; total() > endY - startY && guard < 12; guard++) {
    for (const l of laid) {
      if (l.fontSize <= l.min) continue;
      Object.assign(l, fitWrapped(ctx, l.value, l.family, l.weight, l.fontSize - 2, l.min, INFO_W, l.maxLines));
    }
  }
  const used = laid.reduce((s, l) => s + labelH + l.lines.length * l.lineH, 0);
  const gap = Math.max(8, Math.min(26, (endY - startY - used) / Math.max(1, laid.length - 1)));
  y = startY;
  for (const l of laid) {
    text(ctx, l.label, INFO_X, y + 14, { family: f.body, weight: 600, max: 23, min: 18, w: INFO_W, color: LABEL });
    y += labelH;
    ctx.font = `${l.weight} ${l.fontSize}px ${l.family}`;
    ctx.fillStyle = l.color ?? INK; ctx.textAlign = "left";
    for (const ln of l.lines) { ctx.fillText(ln, INFO_X, y + l.lineH / 2); y += l.lineH; }
    y += gap;
  }
}

/** Largest size (≥ min) at which `value` wraps into ≤ maxLines; at min size the last line is cut with "…". */
export function fitWrapped(ctx: Ctx, value: string, family: string, weight: number, max: number, min: number, maxW: number, maxLines: number) {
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

function footer(ctx: Ctx, f: Fonts, art: HTMLImageElement | null) {
  const y = FOOT_Y;
  ctx.fillStyle = GREEN_DARK; ctx.fillRect(0, y, W, H - y);
  if (art && symbol) {
    // one sentence over two lines; the symbol itself is on Komol's photo
    text(ctx, S.voteLead, W / 2, y + 32, { family: f.body, weight: 600, max: 35, min: 26, w: W - 2 * M, color: "#ffffff", align: "center" });
    text(ctx, `${symbol.bn} মার্কায় ভোট দিন`, W / 2, y + 110, { family: f.display, weight: 800, max: 74, min: 40, w: W - 2 * M, color: GOLD, align: "center" });
  } else slogan(ctx, f, y);
  ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fillRect(M, y + 158, W - 2 * M, 2);
  const by = y + 190;
  text(ctx, S.source, M, by, { family: f.body, weight: 500, max: 23, min: 18, w: 560, color: "rgba(255,255,255,0.7)" });
  text(ctx, site.url.replace(/^https?:\/\//, ""), W - M, by, { family: f.body, weight: 600, max: 23, min: 18, w: 420, color: GOLD, align: "right" });
}

function slogan(ctx: Ctx, f: Fonts, y: number) {
  // one calm line: name in gold, the rest in white
  const lead = S.sloganLead, rest = S.sloganRest;
  let size = 46;
  for (; size > 30; size -= 1) {
    ctx.font = `700 ${size}px ${f.display}`;
    if (ctx.measureText(lead + rest).width <= W - 2 * M) break;
  }
  ctx.font = `700 ${size}px ${f.display}`;
  const lw = ctx.measureText(lead).width, tw = ctx.measureText(lead + rest).width;
  const x0 = (W - tw) / 2, ly = y + 80;
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillStyle = GOLD; ctx.fillText(lead, x0, ly);
  ctx.fillStyle = "#ffffff"; ctx.fillText(rest, x0 + lw, ly);
}

/** One line, shrunk (then cut) to fit `w`. `x` = left edge / centre / right edge by `align`. */
export function text(ctx: Ctx, s: string, x: number, y: number, o: { family: string; weight: number; max: number; min: number; w: number; color: string; align?: "left" | "center" | "right" }) {
  fitLine(ctx, s, o.weight, o.family, o.max, o.min, o.w);
  const t = clipLine(ctx, s, o.w), tw = ctx.measureText(t).width;
  ctx.fillStyle = o.color; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText(t, o.align === "center" ? x - tw / 2 : o.align === "right" ? x - tw : x, y);
}
