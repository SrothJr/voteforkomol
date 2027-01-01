/** Draws one line of text at `size` on a scratch canvas (left-aligned) and finds where the ink really is.
 *  iOS WebKit mis-measures Bangla shaping, so textAlign="center" / measureText() put Bangla off-centre there. */
function inkLine(text: string, font: string, size: number, color: string) {
  const pad = Math.ceil(size);
  const c = document.createElement("canvas");
  c.width = Math.ceil(Math.max(text.length * size * 1.2, 40) + 2 * pad);
  c.height = Math.ceil(size * 2.6);
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = font; g.fillStyle = color; g.textAlign = "left"; g.textBaseline = "middle";
  g.fillText(text, pad, c.height / 2);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let minX = -1, maxX = -1;
  for (let x = 0; x < c.width && minX < 0; x++)
    for (let y = 0; y < c.height; y++) if (d[(y * c.width + x) * 4 + 3] > 8) { minX = x; break; }
  for (let x = c.width - 1; x >= 0 && maxX < 0; x--)
    for (let y = 0; y < c.height; y++) if (d[(y * c.width + x) * 4 + 3] > 8) { maxX = x + 1; break; }
  return minX < 0 ? null : { canvas: c, minX, maxX, width: maxX - minX };
}

/** Centre a line on (cx, cy) by its measured ink, shrinking the font until it fits maxW. */
export function drawCenteredLine(ctx: CanvasRenderingContext2D, text: string, weight: number, family: string,
  size: number, maxW: number, color: string, cx: number, cy: number) {
  let s = size;
  let ink = inkLine(text, `${weight} ${s}px ${family}`, s, color);
  for (let i = 0; ink && ink.width > maxW && s > 14 && i < 6; i++) {
    s = Math.max(14, Math.floor(s * (maxW / ink.width)));
    ink = inkLine(text, `${weight} ${s}px ${family}`, s, color);
  }
  if (!ink) { // nothing drawn (should not happen): fall back to the browser's own centring
    ctx.font = `${weight} ${s}px ${family}`; ctx.fillStyle = color; ctx.fillText(text, cx, cy);
    return;
  }
  ctx.drawImage(ink.canvas, cx - (ink.minX + ink.maxX) / 2, cy - ink.canvas.height / 2);
}
