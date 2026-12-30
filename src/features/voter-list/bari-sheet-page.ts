"use client";

// One A4 page (portrait, 300 dpi) of a bari's printable voter list: 5 voters per row, 4 rows, each box with all
// details from the EC list, in the look of the voter slip. Drawn on the device; always in Bangla like the list itself.

import { loadFonts, readFonts, type Ctx, type Fonts } from "@/features/photocard/canvas-kit";
import { fitWrapped, groupVoterNo, loadSlipFonts, text } from "@/features/voter-slip/slip-card";
import { site, toBnDigits } from "@/lib/site";
import type { ListArea, ListVoter } from "./types";

export const PAGE_W = 2480, PAGE_H = 3508; // 210 × 297 mm at 300 dpi
const COLS = 5, ROWS = 4;
export const PER_PAGE = COLS * ROWS;

const M = 90, GAP = 20; // printers leave ~5 mm white at the edge
const HEAD_Y = 70, HEAD_H = 270, TOP = HEAD_Y + HEAD_H + 36, FOOT = PAGE_H - 120;
const BOX_W = (PAGE_W - 2 * M - (COLS - 1) * GAP) / COLS, BOX_H = (FOOT - TOP - (ROWS - 1) * GAP) / ROWS;

const GOLD = "#ffd02e", GREEN = "#0a7a35", GREEN_DARK = "#063a1f", INK = "#10241a", LABEL = "#2d6a47", LINE = "#9db8a8";

const S = {
  union: "৬নং রাজগঞ্জ ইউনিয়ন, বেগমগঞ্জ, নোয়াখালী", ward: "ওয়ার্ড", area: "ভোটার এলাকা", total: "মোট ভোটার", male: "পুরুষ", female: "মহিলা", page: "পাতা",
  serial: "ক্রমিক নং", father: "পিতা", mother: "মাতা", dob: "জন্ম", occupation: "পেশা", voterNo: "ভোটার নম্বর", address: "ঠিকানা",
  source: "ভোটার তালিকা: বাংলাদেশ নির্বাচন কমিশন", candidate: "ফয়সল ইনাম কমল", role: "চেয়ারম্যান পদপ্রার্থী",
};

export type SheetInfo = { label: string; area: ListArea; male: number; female: number; pages: number };

export async function sheetFonts(): Promise<Fonts> {
  const own = await loadSlipFonts(), f = readFonts();
  if (own) return { display: `"SlipAnek", "SlipNoto", ${f.display}`, body: `"SlipNoto", ${f.body}` };
  await loadFonts(f, Object.values(S).join(""));
  return f;
}

/** Draws page `page` (0-based) with its voters onto the canvas (reused for every page: phones have little memory). */
export function drawSheetPage(canvas: HTMLCanvasElement, f: Fonts, info: SheetInfo, voters: ListVoter[], page: number) {
  canvas.width = PAGE_W; canvas.height = PAGE_H; // also clears it
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  header(ctx, f, info, page);
  voters.forEach((v, i) => box(ctx, f, v, M + (i % COLS) * (BOX_W + GAP), TOP + Math.floor(i / COLS) * (BOX_H + GAP)));
  const y = FOOT + 48;
  text(ctx, S.source, M, y, { family: f.body, weight: 500, max: 30, min: 24, w: 1100, color: LABEL });
  text(ctx, site.url.replace(/^https?:\/\//, ""), PAGE_W - M, y, { family: f.body, weight: 600, max: 30, min: 24, w: 900, color: LABEL, align: "right" });
}

function header(ctx: Ctx, f: Fonts, info: SheetInfo, page: number) {
  const w = PAGE_W - 2 * M, x = M + 48, right = PAGE_W - M - 48;
  ctx.fillStyle = GREEN_DARK;
  ctx.beginPath(); ctx.roundRect(M, HEAD_Y, w, HEAD_H, 28); ctx.fill();
  text(ctx, info.label, x, HEAD_Y + 90, { family: f.display, weight: 800, max: 100, min: 56, w: 1480, color: GOLD });
  text(ctx, `${S.ward} ${toBnDigits(info.area.ward)} · ${S.area}: ${info.area.name} (${toBnDigits(info.area.code)}) · ${S.union}`, x, HEAD_Y + 162,
    { family: f.body, weight: 600, max: 38, min: 28, w: 1560, color: "#ffffff" });
  const n = (v: number) => toBnDigits(v);
  text(ctx, `${S.total} ${n(info.male + info.female)} জন — ${S.male} ${n(info.male)}, ${S.female} ${n(info.female)}`, x, HEAD_Y + 222,
    { family: f.body, weight: 700, max: 38, min: 28, w: 1560, color: GOLD });
  text(ctx, S.candidate, right, HEAD_Y + 82, { family: f.display, weight: 800, max: 64, min: 44, w: 560, color: "#ffffff", align: "right" });
  text(ctx, S.role, right, HEAD_Y + 150, { family: f.body, weight: 600, max: 36, min: 28, w: 560, color: GOLD, align: "right" });
  text(ctx, `${S.page} ${n(page + 1)} / ${n(info.pages)}`, right, HEAD_Y + 218, { family: f.body, weight: 700, max: 38, min: 30, w: 560, color: "#ffffff", align: "right" });
}

type Field = { label: string; value: string; size: number; min: number; weight: number; maxLines: number; family: string; color: string; /** label above the value instead of beside it */ stacked?: boolean };

function box(ctx: Ctx, f: Fonts, v: ListVoter, x: number, y: number) {
  const pad = 22, ix = x + pad, iw = BOX_W - 2 * pad, strip = 96;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, BOX_W, BOX_H, 20); ctx.clip();
  ctx.fillStyle = "#e9f4ed"; ctx.fillRect(x, y, BOX_W, strip);
  ctx.restore();
  ctx.strokeStyle = LINE; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, BOX_W, BOX_H, 20); ctx.stroke();

  // serial number (within the area's men's or women's list) and which list it is
  const mid = y + strip / 2 + 2;
  ctx.font = `600 27px ${f.body}`;
  const lw = ctx.measureText(S.serial).width;
  text(ctx, S.serial, ix, mid, { family: f.body, weight: 600, max: 27, min: 27, w: lw + 2, color: LABEL });
  const male = v.gender === "male", gender = male ? S.male : S.female, pw = 104;
  text(ctx, toBnDigits(v.serial), ix + lw + 14, mid + 8, { family: f.display, weight: 800, max: 62, min: 40, w: iw - lw - pw - 28, color: GREEN });
  ctx.fillStyle = male ? GREEN_DARK : GOLD;
  ctx.beginPath(); ctx.roundRect(ix + iw - pw, mid - 24, pw, 48, 24); ctx.fill();
  text(ctx, gender, ix + iw - pw / 2, mid + 1, { family: f.body, weight: 700, max: 28, min: 22, w: pw - 14, color: male ? "#ffffff" : GREEN_DARK, align: "center" });

  const [yy, mm, dd] = v.dob.split("-");
  const row = (label: string, value: string, lines = 2): Field => ({ label, value: value || "—", size: 34, min: 26, weight: 600, maxLines: lines, family: f.body, color: INK });
  const fields: Field[] = [
    { label: "", value: v.name, size: 46, min: 32, weight: 800, maxLines: 2, family: f.display, color: GREEN_DARK },
    row(S.father, v.father), row(S.mother, v.mother),
    row(S.dob, toBnDigits(`${dd}/${mm}/${yy}`), 1), row(S.occupation, v.occupation),
    { label: S.voterNo, value: groupVoterNo(v.voterNo), size: 43, min: 34, weight: 700, maxLines: 1, family: f.body, color: GREEN_DARK, stacked: true },
    { label: S.address, value: v.address, size: 31, min: 23, weight: 500, maxLines: 4, family: f.body, color: INK, stacked: true },
  ];
  const labelW = 84, labelH = 36;
  const fit = (fd: Field, max: number) => {
    const r = fitWrapped(ctx, fd.value, fd.family, fd.weight, max, fd.min, fd.label && !fd.stacked ? iw - labelW : iw, fd.maxLines);
    // a name shrunk onto one line keeps the full line height, so the lines of neighbouring boxes stay level
    return max === fd.size && r.lines.length === 1 ? { ...r, lineH: Math.round(fd.size * 1.32) } : r;
  };
  const laid = fields.map((fd) => ({ ...fd, ...fit(fd, fd.size) }));
  const height = () => laid.reduce((s, l) => s + l.lines.length * l.lineH + (l.stacked ? labelH : 0), 0);
  const top = y + strip + 14, room = y + BOX_H - 16 - top, minGap = 6;
  // long texts: shrink step by step until everything fits, then spread what is left
  for (let guard = 0; height() + minGap * (laid.length - 1) > room && guard < 12; guard++) {
    for (const l of laid) if (l.fontSize > l.min) Object.assign(l, fit(l, l.fontSize - 2));
  }
  const gap = Math.max(minGap, Math.min(20, (room - height()) / (laid.length - 1)));
  let cy = top;
  for (const l of laid) {
    const beside = l.label && !l.stacked;
    if (l.label) text(ctx, l.label, ix, cy + (beside ? l.lineH / 2 : labelH / 2), { family: f.body, weight: 600, max: 27, min: 22, w: beside ? labelW - 8 : iw, color: LABEL });
    if (l.stacked) cy += labelH;
    ctx.font = `${l.weight} ${l.fontSize}px ${l.family}`;
    ctx.fillStyle = l.color; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    for (const ln of l.lines) { ctx.fillText(ln, beside ? ix + labelW : ix, cy + l.lineH / 2); cy += l.lineH; }
    cy += gap;
  }
}
