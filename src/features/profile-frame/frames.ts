import { drawSymbolDisc } from "@/features/symbol/canvas";

/**
 * Profile picture frames: transparent 1080×1080 overlays rendered from the private design/templates/profile-frame.html
 * (f1–f4: a ring with a round hole) and profile-frame-2.html (f5–f8: the photo fills the square, the design covers
 * only the lower part). Facebook shows the circle inside the square.
 */
export const SIZE = 1080;
/** Diameter of the photo hole (centred) for set 1; set 2 lets the photo fill the whole square. */
export const HOLE = 940;

export const frameIds = ["f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8"] as const;
export type FrameId = (typeof frameIds)[number];
/** Picker rows, each best first: new set on top. The first frame is the default. */
export const frameRows: FrameId[][] = [["f5", "f6", "f8", "f7"], ["f1", "f4", "f3", "f2"]];
export const defaultFrame: FrameId = frameRows[0][0];
/** Photo size at zoom 1 for a frame (the photo just covers this square, centred). */
export const holeOf = (id: FrameId) => (["f1", "f2", "f3", "f4"].includes(id) ? HOLE : SIZE);
export const frameAsset = (id: FrameId, thumb = false) => `/frames/${id}${thumb ? "-thumb" : ""}.webp`;

/** Where the election symbol's round badge sits (drawn live over the frame, inside Facebook's circle). */
export const symbolSpots: Record<FrameId, { cx: number; cy: number; r: number; edge?: string }> = {
  f1: { cx: 920, cy: 492, r: 108, edge: "#ffd400" }, f2: { cx: 900, cy: 470, r: 118, edge: "#ffffff" },
  f3: { cx: 160, cy: 492, r: 108, edge: "#ffd400" }, f4: { cx: 920, cy: 492, r: 108, edge: "#0a7a35" },
  f5: { cx: 848, cy: 640, r: 118, edge: "#ffd54a" }, f6: { cx: 812, cy: 790, r: 138, edge: "#ffd54a" },
  f7: { cx: 858, cy: 690, r: 118, edge: "#f2c94c" }, f8: { cx: 268, cy: 618, r: 118, edge: "#ffd54a" },
};

export type View = { zoom: number; dx: number; dy: number }; // offset of the photo's centre from the frame's centre, in frame pixels
export const MIN_ZOOM = 0.6, MAX_ZOOM = 5;
const SLACK = 150; // lets a tightly cropped face move out from under the text band

/** Photo size at a zoom level; zoom 1 = the photo just fills the hole. */
function fit(src: HTMLCanvasElement, zoom: number, hole: number) {
  const k = (hole / Math.min(src.width, src.height)) * zoom;
  return { w: src.width * k, h: src.height * k };
}

export function clampView(src: HTMLCanvasElement, v: View, hole: number): View {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom));
  const { w, h } = fit(src, zoom, hole);
  const limit = (side: number, value: number) => {
    const max = Math.abs(side - hole) / 2 + SLACK;
    return Math.min(max, Math.max(-max, value));
  };
  return { zoom, dx: limit(w, v.dx), dy: limit(h, v.dy) };
}

/** Portrait photos: show more of the upper part, where the head usually is. */
export function startView(src: HTMLCanvasElement, hole: number): View {
  return { zoom: 1, dx: 0, dy: (fit(src, 1, hole).h - hole) * 0.25 };
}

/** A tiny copy of the photo: stretched over the hole it looks blurred (ctx.filter is missing in older Safari). */
export function makeBackdrop(src: HTMLCanvasElement) {
  const c = document.createElement("canvas");
  c.width = c.height = 12;
  const side = Math.min(src.width, src.height);
  c.getContext("2d")!.drawImage(src, (src.width - side) / 2, (src.height - side) / 2, side, side, 0, 0, 12, 12);
  return c;
}

export function drawFrame(canvas: HTMLCanvasElement, frame: HTMLImageElement, photo: { src: HTMLCanvasElement; backdrop: HTMLCanvasElement; view: View; hole: number } | null, silhouette: HTMLImageElement,
  badge: { art: HTMLImageElement | null; id: FrameId }) {
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#dfe7e1";
  ctx.fillRect(0, 0, SIZE, SIZE);
  if (photo) {
    const { src, backdrop, view, hole } = photo;
    const { w, h } = fit(src, view.zoom, hole);
    ctx.drawImage(backdrop, 0, 0, SIZE, SIZE);
    ctx.drawImage(src, SIZE / 2 + view.dx - w / 2, SIZE / 2 + view.dy - h / 2, w, h);
  } else {
    ctx.drawImage(silhouette, SIZE / 2 - 360, 130, 720, 926);
  }
  ctx.drawImage(frame, 0, 0, SIZE, SIZE);
  drawSymbolDisc(ctx, badge.art, symbolSpots[badge.id]);
}
