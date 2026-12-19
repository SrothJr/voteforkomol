"use client";

import type { PosterTemplate, TagSpec } from "./templates";
import type { PreparedPhoto } from "./vision";

export type Adjust = { dx: number; dy: number; zoom: number; bright: number };
export const defaultAdjust: Adjust = { dx: 0, dy: 0, zoom: 1, bright: 1 };

export type Layers = { below: HTMLImageElement; above: HTMLImageElement };
/** display/body: site fonts (Baloo, Hind); noto: Noto Sans Bengali for tags with font "noto" (falls back to display/body). */
export type Fonts = { display: string; body: string; noto?: string };

/** Where the cutout goes on the poster, before user adjustments. */
export function basePlacement(t: PosterTemplate, p: PreparedPhoto) {
  const { cutout, face } = p;
  if (face) {
    const scale = t.slot.faceW / face.width;
    const roll = Math.max(-0.21, Math.min(0.21, face.roll)); // straighten up to ±12°
    return { scale, rotate: -roll, anchorX: face.eyeX, anchorY: face.eyeY, x: t.slot.cx, y: t.slot.eyeY };
  }
  // No face found: fit the person into the slot by height.
  const boxH = (t.slot.fadeTo - t.slot.eyeY) * 1.5;
  const scale = boxH / cutout.height;
  return { scale, rotate: 0, anchorX: cutout.width / 2, anchorY: 0, x: t.slot.cx, y: t.slot.eyeY - t.slot.faceW * 0.9 };
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: TagSpec["radius"]) {
  const [tl, tr, br, bl] = typeof r === "number" ? [r, r, r, r] : r;
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y); ctx.arcTo(x + w, y, x + w, y + tr, tr);
  ctx.lineTo(x + w, y + h - br); ctx.arcTo(x + w, y + h, x + w - br, y + h, br);
  ctx.lineTo(x + bl, y + h); ctx.arcTo(x, y + h, x, y + h - bl, bl);
  ctx.lineTo(x, y + tl); ctx.arcTo(x, y, x + tl, y, tl);
  ctx.closePath();
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, weight: number, family: string, size: number, maxW: number) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${family}`; s -= 1; } while (ctx.measureText(text).width > maxW && s > 14);
}

function drawTag(ctx: CanvasRenderingContext2D, tag: TagSpec, name: string, role: string, fonts: Fonts) {
  const { x, y, w, h } = tag;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(((tag.rotate ?? 0) * Math.PI) / 180);
  ctx.translate(-w / 2, -h / 2);

  roundRectPath(ctx, 0, 0, w, h, tag.radius);
  if (Array.isArray(tag.fill)) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, tag.fill[0]); g.addColorStop(1, tag.fill[1]);
    ctx.fillStyle = g;
  } else ctx.fillStyle = tag.fill;
  if (tag.shadow) { ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8; }
  ctx.fill();
  ctx.shadowColor = "transparent";

  if (tag.leftBar) {
    ctx.save(); roundRectPath(ctx, 0, 0, w, h, tag.radius); ctx.clip();
    ctx.fillStyle = tag.leftBar.color; ctx.fillRect(0, 0, tag.leftBar.width, h);
    ctx.restore();
  }
  if (tag.inner) {
    const b = (tag.border?.width ?? 0) + tag.inner.width / 2;
    const r = typeof tag.radius === "number" ? Math.max(0, tag.radius - b) : tag.radius;
    roundRectPath(ctx, b, b, w - 2 * b, h - 2 * b, r);
    ctx.lineWidth = tag.inner.width; ctx.strokeStyle = tag.inner.color; ctx.stroke();
  }
  if (tag.border) {
    roundRectPath(ctx, 0, 0, w, h, tag.radius);
    ctx.lineWidth = tag.border.width; ctx.strokeStyle = tag.border.color; ctx.stroke();
  }

  const padL = (tag.leftBar?.width ?? 0) + 20, padR = 20;
  const cx = padL + (w - padL - padR) / 2, maxW = w - padL - padR;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const noto = tag.font === "noto" && fonts.noto;
  const nameFont = noto ? [700, fonts.noto!] as const : [800, fonts.display] as const;
  const roleFont = noto ? [500, fonts.noto!] as const : [700, fonts.body] as const;
  if (name) {
    fitFont(ctx, name, nameFont[0], nameFont[1], tag.nameSize ?? 40, maxW);
    ctx.fillStyle = tag.nameColor; ctx.fillText(name, cx, h * 0.39);
    fitFont(ctx, role, roleFont[0], roleFont[1], tag.roleSize ?? 26, maxW);
    ctx.fillStyle = tag.roleColor; ctx.fillText(role, cx, h * 0.75);
  } else {
    fitFont(ctx, role, 700, roleFont[1], tag.roleSoloSize ?? 36, maxW);
    ctx.fillStyle = tag.roleColor; ctx.fillText(role, cx, h * 0.54);
  }
  ctx.restore();
}

/** Supporter on a transparent poster-sized canvas: placed, straightened, brightened, faded at the bottom. */
function supporterLayer(t: PosterTemplate, p: PreparedPhoto, adj: Adjust) {
  const c = document.createElement("canvas");
  c.width = t.width; c.height = t.height;
  const ctx = c.getContext("2d")!;
  const b = basePlacement(t, p);
  ctx.translate(b.x + adj.dx, b.y + adj.dy);
  ctx.rotate(b.rotate);
  ctx.scale(b.scale * adj.zoom, b.scale * adj.zoom);
  ctx.translate(-b.anchorX, -b.anchorY);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(p.cutout, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  if (adj.bright !== 1) { // manual brightness (canvas filter is not available everywhere, so blend)
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = adj.bright > 1 ? `rgba(255,255,255,${Math.min(0.5, adj.bright - 1)})` : `rgba(0,0,0,${Math.min(0.5, 1 - adj.bright)})`;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  // fade out the bottom so the body melts into the slogan area
  ctx.globalCompositeOperation = "destination-out";
  const g = ctx.createLinearGradient(0, t.slot.fadeFrom, 0, t.slot.fadeTo);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)");
  ctx.fillStyle = g;
  ctx.fillRect(0, t.slot.fadeFrom, c.width, c.height - t.slot.fadeFrom);
  ctx.globalCompositeOperation = "source-over";
  return c;
}

export function composePoster(
  canvas: HTMLCanvasElement, t: PosterTemplate, layers: Layers, photo: PreparedPhoto | null,
  adj: Adjust, name: string, role: string, fonts: Fonts,
) {
  canvas.width = t.width; canvas.height = t.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(layers.below, 0, 0, t.width, t.height);

  if (photo) {
    const sup = supporterLayer(t, photo, adj);
    for (const gl of t.glow) { // each pass adds one glow/shadow, image drawn on top last
      ctx.save();
      ctx.shadowColor = gl.color; ctx.shadowBlur = gl.blur;
      ctx.shadowOffsetX = gl.dx ?? 0; ctx.shadowOffsetY = gl.dy ?? 0;
      ctx.drawImage(sup, 0, 0);
      ctx.restore();
    }
    ctx.drawImage(sup, 0, 0);
  }

  ctx.drawImage(layers.above, 0, 0, t.width, t.height);
  drawTag(ctx, t.tag, name.trim(), role.trim(), fonts);
}
