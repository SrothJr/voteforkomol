"use client";

/**
 * On-device photo preparation (nothing is uploaded):
 *  1. downscale + fix orientation
 *  2. find the face (MediaPipe BlazeFace)  → eye centre, face width, head tilt
 *  3. cut the person out (MediaPipe selfie segmenter) → refined, feathered alpha
 *  4. gentle brightness balance so dark phone photos match the poster
 * Models and WASM are self-hosted under /mediapipe and /models.
 */

import type { FaceDetector, ImageSegmenter } from "@mediapipe/tasks-vision";

export type FaceInfo = { eyeX: number; eyeY: number; width: number; roll: number };
export type PreparedPhoto = { cutout: HTMLCanvasElement; face: FaceInfo | null; faceCount: number };

const MAX_SIDE = 1280;
let tools: Promise<{ detector: FaceDetector; segmenter: ImageSegmenter }> | null = null;

function loadTools() {
  tools ??= (async () => {
    const { FilesetResolver, FaceDetector, ImageSegmenter } = await import("@mediapipe/tasks-vision");
    const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
    const [detector, segmenter] = await Promise.all([
      FaceDetector.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: "/models/blaze_face_short_range.tflite", delegate: "CPU" },
        runningMode: "IMAGE",
        minDetectionConfidence: 0.5,
      }),
      ImageSegmenter.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: "/models/selfie_segmenter.tflite", delegate: "CPU" },
        runningMode: "IMAGE",
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      }),
    ]);
    return { detector, segmenter };
  })();
  tools.catch(() => { tools = null; }); // allow retry after a network failure
  return tools;
}

/** Start downloading models early (e.g. when the poster page opens). */
export function warmUp() { void loadTools(); }

async function toCanvas(file: Blob): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file); // honours EXIF orientation in modern browsers
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/**
 * Drop stray blobs (other people, hands, objects): keep only the region connected to the face,
 * or the largest region when no face was found. Works on the small model-resolution mask.
 */
function keepMainPerson(conf: Float32Array, w: number, h: number, seed: { x: number; y: number } | null) {
  const on = (i: number) => conf[i] > 0.4;
  const label = new Int32Array(w * h);
  const sizes = [0];
  const stack: number[] = [];
  for (let start = 0; start < w * h; start++) {
    if (!on(start) || label[start]) continue;
    const id = sizes.length;
    let size = 0;
    label[start] = id; stack.push(start);
    while (stack.length) {
      const i = stack.pop()!; size++;
      const x = i % w, y = (i / w) | 0;
      if (x > 0 && on(i - 1) && !label[i - 1]) { label[i - 1] = id; stack.push(i - 1); }
      if (x < w - 1 && on(i + 1) && !label[i + 1]) { label[i + 1] = id; stack.push(i + 1); }
      if (y > 0 && on(i - w) && !label[i - w]) { label[i - w] = id; stack.push(i - w); }
      if (y < h - 1 && on(i + w) && !label[i + w]) { label[i + w] = id; stack.push(i + w); }
    }
    sizes.push(size);
  }
  if (sizes.length <= 2) return conf; // one region (or none): nothing to remove

  let keep = 0;
  if (seed) { // region under (or nearest to) the eyes
    const sx = Math.min(w - 1, Math.round(seed.x * w)), sy = Math.min(h - 1, Math.round(seed.y * h));
    for (let r = 0; r < 12 && !keep; r++)
      for (let dy = -r; dy <= r && !keep; dy++) for (let dx = -r; dx <= r && !keep; dx++) {
        const x = sx + dx, y = sy + dy;
        if (x >= 0 && y >= 0 && x < w && y < h) keep = label[y * w + x];
      }
  }
  if (!keep) keep = sizes.indexOf(Math.max(...sizes.slice(1)));

  // Grow the kept region by 2px so its soft edge survives, zero everything else.
  const grown = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (label[i] === keep) {
    const x = i % w, y = (i / w) | 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h) grown[yy * w + xx] = 1;
    }
  }
  const out = new Float32Array(conf.length);
  for (let i = 0; i < conf.length; i++) out[i] = grown[i] ? conf[i] : 0;
  return out;
}

export async function preparePhoto(file: Blob): Promise<PreparedPhoto> {
  const [src, { detector, segmenter }] = await Promise.all([toCanvas(file), loadTools()]);
  const W = src.width, H = src.height;

  // --- face ---
  const det = detector.detect(src).detections;
  let face: FaceInfo | null = null;
  let faceBox: { x: number; y: number; w: number; h: number } | null = null;
  if (det.length) {
    const best = det.reduce((a, b) => ((a.boundingBox?.width ?? 0) >= (b.boundingBox?.width ?? 0) ? a : b));
    const bb = best.boundingBox!;
    const [re, le] = best.keypoints; // right eye, left eye (normalised)
    const ex = ((re.x + le.x) / 2) * W, ey = ((re.y + le.y) / 2) * H;
    const roll = Math.atan2((le.y - re.y) * H, (le.x - re.x) * W);
    face = { eyeX: ex, eyeY: ey, width: bb.width, roll };
    faceBox = { x: bb.originX, y: bb.originY, w: bb.width, h: bb.height };
  }

  // --- person mask ---
  const seg = segmenter.segment(src);
  const masks = seg.confidenceMasks ?? [];
  const m = masks[masks.length - 1]; // selfie model: last mask = person confidence
  const mw = m.width, mh = m.height;
  const conf = keepMainPerson(m.getAsFloat32Array(), mw, mh, face ? { x: face.eyeX / W, y: face.eyeY / H } : null);
  // Write confidence into a small canvas and let the browser upscale it smoothly.
  const mc = document.createElement("canvas");
  mc.width = mw; mc.height = mh;
  const mctx = mc.getContext("2d")!;
  const mid = mctx.createImageData(mw, mh);
  for (let i = 0; i < conf.length; i++) mid.data[i * 4 + 3] = Math.round(conf[i] * 255);
  mctx.putImageData(mid, 0, 0);
  masks.forEach((mm) => mm.close());

  const up = document.createElement("canvas");
  up.width = W; up.height = H;
  const uctx = up.getContext("2d")!;
  uctx.imageSmoothingQuality = "high";
  uctx.drawImage(mc, 0, 0, W, H);
  const alpha = uctx.getImageData(0, 0, W, H).data;

  // --- brightness balance (based on the face, or the whole person) ---
  const ctx = src.getContext("2d", { willReadFrequently: true })!;
  const img = ctx.getImageData(0, 0, W, H);
  const px = img.data;
  let sum = 0, n = 0;
  const fx0 = faceBox ? Math.max(0, Math.floor(faceBox.x)) : 0, fy0 = faceBox ? Math.max(0, Math.floor(faceBox.y)) : 0;
  const fx1 = faceBox ? Math.min(W, Math.ceil(faceBox.x + faceBox.w)) : W, fy1 = faceBox ? Math.min(H, Math.ceil(faceBox.y + faceBox.h)) : H;
  for (let y = fy0; y < fy1; y += 2) for (let x = fx0; x < fx1; x += 2) {
    const i = (y * W + x) * 4;
    if (alpha[i + 3] < 128) continue;
    sum += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]; n++;
  }
  const mean = n ? sum / n / 255 : 0.55;
  const gain = Math.min(1.35, Math.max(0.9, 0.58 / Math.max(mean, 0.05)));

  // --- apply refined alpha + gain, track bounds ---
  let minX = W, minY = H, maxX = 0, maxY = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const a = smooth(0.35, 0.75, alpha[i + 3] / 255);
    px[i + 3] = Math.round(a * 255);
    if (gain !== 1) {
      px[i] = Math.min(255, px[i] * gain);
      px[i + 1] = Math.min(255, px[i + 1] * gain);
      px[i + 2] = Math.min(255, px[i + 2] * gain);
    }
    if (a > 0.1) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  }
  ctx.putImageData(img, 0, 0);

  if (maxX <= minX || maxY <= minY) { minX = 0; minY = 0; maxX = W - 1; maxY = H - 1; }
  const pad = 8;
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(W - 1, maxX + pad); maxY = Math.min(H - 1, maxY + pad);

  // Crop to the person and soften the edge by ~1px.
  const cut = document.createElement("canvas");
  cut.width = maxX - minX + 1; cut.height = maxY - minY + 1;
  const cctx = cut.getContext("2d")!;
  cctx.drawImage(src, minX, minY, cut.width, cut.height, 0, 0, cut.width, cut.height);

  if (face) { face.eyeX -= minX; face.eyeY -= minY; }
  return { cutout: cut, face, faceCount: det.length };
}
