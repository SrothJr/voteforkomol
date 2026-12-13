/**
 * Profile picture frames: transparent 1080×1080 overlays rendered from the private design/templates/profile-frame.html.
 * Facebook shows the circle inside the square, so the frame is a ring with a round hole for the photo.
 */
export const SIZE = 1080;
/** Diameter of the photo hole (centred, the same in every design). */
export const HOLE = 940;

export const frameIds = ["f1", "f2", "f3", "f4"] as const;
export type FrameId = (typeof frameIds)[number];
export const frameAsset = (id: FrameId, thumb = false) => `/frames/${id}${thumb ? "-thumb" : ""}.webp`;

export type View = { zoom: number; dx: number; dy: number }; // offset of the photo's centre from the frame's centre, in frame pixels
export const MIN_ZOOM = 0.6, MAX_ZOOM = 5;
const SLACK = 150; // lets a tightly cropped face move out from under the text band

/** Photo size at a zoom level; zoom 1 = the photo just fills the hole. */
function fit(src: HTMLCanvasElement, zoom: number) {
  const k = (HOLE / Math.min(src.width, src.height)) * zoom;
  return { w: src.width * k, h: src.height * k };
}

export function clampView(src: HTMLCanvasElement, v: View): View {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom));
  const { w, h } = fit(src, zoom);
  const limit = (side: number, value: number) => {
    const max = Math.abs(side - HOLE) / 2 + SLACK;
    return Math.min(max, Math.max(-max, value));
  };
  return { zoom, dx: limit(w, v.dx), dy: limit(h, v.dy) };
}

/** Portrait photos: show more of the upper part, where the head usually is. */
export function startView(src: HTMLCanvasElement): View {
  return { zoom: 1, dx: 0, dy: (fit(src, 1).h - HOLE) * 0.25 };
}

/** A tiny copy of the photo: stretched over the hole it looks blurred (ctx.filter is missing in older Safari). */
export function makeBackdrop(src: HTMLCanvasElement) {
  const c = document.createElement("canvas");
  c.width = c.height = 12;
  const side = Math.min(src.width, src.height);
  c.getContext("2d")!.drawImage(src, (src.width - side) / 2, (src.height - side) / 2, side, side, 0, 0, 12, 12);
  return c;
}

export function drawFrame(canvas: HTMLCanvasElement, frame: HTMLImageElement, photo: { src: HTMLCanvasElement; backdrop: HTMLCanvasElement; view: View } | null, silhouette: HTMLImageElement) {
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#dfe7e1";
  ctx.fillRect(0, 0, SIZE, SIZE);
  if (photo) {
    const { src, backdrop, view } = photo;
    const { w, h } = fit(src, view.zoom);
    ctx.drawImage(backdrop, 0, 0, SIZE, SIZE);
    ctx.drawImage(src, SIZE / 2 + view.dx - w / 2, SIZE / 2 + view.dy - h / 2, w, h);
  } else {
    ctx.drawImage(silhouette, SIZE / 2 - 360, 130, 720, 926);
  }
  ctx.drawImage(frame, 0, 0, SIZE, SIZE);
}
