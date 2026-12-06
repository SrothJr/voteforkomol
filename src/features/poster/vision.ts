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

/** Decode a photo (EXIF orientation honoured) into a canvas no larger than maxSide. */
export async function loadSource(file: Blob, maxSide = MAX_SIDE): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file); // honours EXIF orientation in modern browsers
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}

async function toCanvas(input: Blob | HTMLCanvasElement): Promise<HTMLCanvasElement> {
  if (!(input instanceof HTMLCanvasElement)) return loadSource(input);
  const k = Math.min(1, MAX_SIDE / Math.max(input.width, input.height));
  const c = document.createElement("canvas"); // always a private copy: preparePhoto draws into it
  c.width = Math.round(input.width * k); c.height = Math.round(input.height * k);
  c.getContext("2d")!.drawImage(input, 0, 0, c.width, c.height);
  return c;
}

/**
 * Largest face in a canvas (pixel coords), used to pre-frame the crop screen.
 * The short-range detector misses small faces (wide or group photos), so if the whole image finds nothing
 * we scan overlapping square tiles at two sizes.
 */
export async function findFace(c: HTMLCanvasElement): Promise<{ eyeX: number; eyeY: number; width: number } | null> {
  const { detector } = await loadTools();
  const scan = (x: number, y: number, side: number, src: HTMLCanvasElement) => {
    let input = src;
    if (side) {
      input = document.createElement("canvas");
      input.width = input.height = Math.min(512, side);
      input.getContext("2d")!.drawImage(src, x, y, side, side, 0, 0, input.width, input.height);
    }
    const w = side || src.width, h = side || src.height;
    return detector.detect(input).detections.map((d) => {
      const [re, le] = d.keypoints;
      return { eyeX: x + ((re.x + le.x) / 2) * w, eyeY: y + ((re.y + le.y) / 2) * h, width: (d.boundingBox!.width / input.width) * w, score: d.categories?.[0]?.score ?? 0 };
    });
  };
  let found = scan(0, 0, 0, c);
  const m = Math.min(c.width, c.height);
  for (const side of [m, Math.round(m / 2)]) {
    if (found.length || side < 160) break;
    const step = Math.round(side / 2);
    for (let y = 0; y + side <= c.height + 1; y += step) {
      for (let x = 0; x + side <= c.width + 1; x += step) found.push(...scan(Math.min(x, c.width - side), Math.min(y, c.height - side), side, c));
      if (y + side >= c.height) break;
    }
  }
  if (!found.length) return null;
  found = found.filter((f) => f.score >= 0.6).length ? found.filter((f) => f.score >= 0.6) : found;
  const best = found.reduce((a, b) => (a.width >= b.width ? a : b));
  return { eyeX: best.eyeX, eyeY: best.eyeY, width: best.width };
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

/** Run the segmenter on one region of the source; returns the person confidence on that region's model grid. */
function segmentRegion(segmenter: ImageSegmenter, src: HTMLCanvasElement, r: Rect, seed: { x: number; y: number } | null) {
  let input: HTMLCanvasElement = src;
  if (r.x !== 0 || r.y !== 0 || r.w !== src.width || r.h !== src.height) {
    input = document.createElement("canvas");
    input.width = r.w; input.height = r.h;
    input.getContext("2d")!.drawImage(src, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
  }
  const seg = segmenter.segment(input);
  const masks = seg.confidenceMasks ?? [];
  const m = masks[masks.length - 1]; // selfie model: last mask = person confidence
  const out = { w: m.width, h: m.height, conf: keepMainPerson(m.getAsFloat32Array(), m.width, m.height, seed) };
  masks.forEach((mm) => mm.close());
  return out;
}

type Rect = { x: number; y: number; w: number; h: number };

/** Bilinear sample of a w×h float grid at continuous grid coords. */
function sample(a: Float32Array, w: number, h: number, x: number, y: number) {
  x = Math.min(w - 1, Math.max(0, x)); y = Math.min(h - 1, Math.max(0, y));
  const x0 = x | 0, y0 = y | 0, x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
  const fx = x - x0, fy = y - y0;
  const top = a[y0 * w + x0] * (1 - fx) + a[y0 * w + x1] * fx;
  const bot = a[y1 * w + x0] * (1 - fx) + a[y1 * w + x1] * fx;
  return top * (1 - fy) + bot * fy;
}

/** Separable box mean with radius r (edge-normalised), O(n). */
function boxMean(src: Float32Array, w: number, h: number, r: number, tmp: Float32Array, out: Float32Array) {
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let s = 0;
    for (let x = 0; x <= Math.min(r, w - 1); x++) s += src[row + x];
    for (let x = 0; x < w; x++) {
      const lo = x - r - 1, hi = x + r;
      if (hi < w && x > 0) s += src[row + hi];
      if (lo >= 0) s -= src[row + lo];
      tmp[row + x] = s / (Math.min(w - 1, hi) - Math.max(0, x - r) + 1);
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = 0; y <= Math.min(r, h - 1); y++) s += tmp[y * w + x];
    for (let y = 0; y < h; y++) {
      const lo = y - r - 1, hi = y + r;
      if (hi < h && y > 0) s += tmp[hi * w + x];
      if (lo >= 0) s -= tmp[lo * w + x];
      out[y * w + x] = s / (Math.min(h - 1, hi) - Math.max(0, y - r) + 1);
    }
  }
  return out;
}

/**
 * Colour guided filter (He et al.): snaps the blurry model mask to real colour edges in the photo.
 * Runs on a small grid; returns per-pixel linear coefficients (a_r, a_g, a_b, b) to apply at full resolution.
 */
function guidedCoefficients(rgb: Float32Array[], p: Float32Array, w: number, h: number, r: number, eps: number) {
  const n = w * h, tmp = new Float32Array(n);
  const mean = (x: Float32Array) => boxMean(x, w, h, r, tmp, new Float32Array(n));
  const mul = (x: Float32Array, y: Float32Array) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = x[i] * y[i]; return o; };
  const [R, G, B] = rgb;
  const mR = mean(R), mG = mean(G), mB = mean(B), mP = mean(p);
  const cRP = mean(mul(R, p)), cGP = mean(mul(G, p)), cBP = mean(mul(B, p));
  const vRR = mean(mul(R, R)), vRG = mean(mul(R, G)), vRB = mean(mul(R, B));
  const vGG = mean(mul(G, G)), vGB = mean(mul(G, B)), vBB = mean(mul(B, B));
  const aR = new Float32Array(n), aG = new Float32Array(n), aB = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const mr = mR[i], mg = mG[i], mb = mB[i], mp = mP[i];
    const pr = cRP[i] - mr * mp, pg = cGP[i] - mg * mp, pb = cBP[i] - mb * mp;
    const rr = vRR[i] - mr * mr + eps, rg = vRG[i] - mr * mg, rb = vRB[i] - mr * mb;
    const gg = vGG[i] - mg * mg + eps, gb = vGB[i] - mg * mb, bb = vBB[i] - mb * mb + eps;
    // inverse of the symmetric 3×3 covariance
    const i00 = gg * bb - gb * gb, i01 = gb * rb - rg * bb, i02 = rg * gb - gg * rb;
    const i11 = rr * bb - rb * rb, i12 = rb * rg - rr * gb, i22 = rr * gg - rg * rg;
    const det = rr * i00 + rg * i01 + rb * i02;
    const ar = (i00 * pr + i01 * pg + i02 * pb) / det;
    const ag = (i01 * pr + i11 * pg + i12 * pb) / det;
    const ab = (i02 * pr + i12 * pg + i22 * pb) / det;
    aR[i] = ar; aG[i] = ag; aB[i] = ab;
    b[i] = mp - ar * mr - ag * mg - ab * mb;
  }
  return [mean(aR), mean(aG), mean(aB), mean(b)];
}

const GRID = 640; // working size for mask refinement (memory-friendly on phones)

export async function preparePhoto(file: Blob | HTMLCanvasElement): Promise<PreparedPhoto> {
  const [src, { detector, segmenter }] = await Promise.all([toCanvas(file), loadTools()]);
  const W = src.width, H = src.height;

  // --- face ---
  const det = detector.detect(src).detections;
  let face: FaceInfo | null = null;
  let faceBox: Rect | null = null;
  if (det.length) {
    const best = det.reduce((a, b) => ((a.boundingBox?.width ?? 0) >= (b.boundingBox?.width ?? 0) ? a : b));
    const bb = best.boundingBox!;
    const [re, le] = best.keypoints; // right eye, left eye (normalised)
    const ex = ((re.x + le.x) / 2) * W, ey = ((re.y + le.y) / 2) * H;
    const roll = Math.atan2((le.y - re.y) * H, (le.x - re.x) * W);
    face = { eyeX: ex, eyeY: ey, width: bb.width, roll };
    faceBox = { x: bb.originX, y: bb.originY, w: bb.width, h: bb.height };
  }

  // --- coarse person mask on a small grid ---
  const k = Math.min(1, GRID / Math.max(W, H));
  const gw = Math.max(1, Math.round(W * k)), gh = Math.max(1, Math.round(H * k));
  const n = gw * gh;
  const seedOf = (r: Rect) => (face ? { x: (face.eyeX - r.x) / r.w, y: (face.eyeY - r.y) / r.h } : null);
  const full: Rect = { x: 0, y: 0, w: W, h: H };
  const passes: { rect: Rect; m: ReturnType<typeof segmentRegion> }[] = [{ rect: full, m: segmentRegion(segmenter, src, full, seedOf(full)) }];
  if (face) {
    // Second pass on a square around head + shoulders: the model works on a square input, so this gives it
    // undistorted, higher-resolution pixels where the edges matter most (hair, face, collar).
    const side = Math.round(Math.min(W, H, face.width * 4.6));
    const cx = Math.min(W - side, Math.max(0, Math.round(face.eyeX - side / 2)));
    const cy = Math.min(H - side, Math.max(0, Math.round(face.eyeY - face.width * 1.5)));
    const rect = { x: cx, y: cy, w: side, h: side };
    if (side < 0.97 * Math.max(W, H)) passes.push({ rect, m: segmentRegion(segmenter, src, rect, seedOf(rect)) });
  }
  const p = new Float32Array(n);
  const wsum = new Float32Array(n);
  passes.forEach(({ rect, m }, idx) => {
    const fe = idx === 0 ? 0 : 0.06 * rect.w; // feather the crop's inner borders
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const x = (gx + 0.5) / k, y = (gy + 0.5) / k;
      if (x < rect.x || y < rect.y || x >= rect.x + rect.w || y >= rect.y + rect.h) continue;
      let wt = 1;
      if (fe) {
        const d = Math.min(
          rect.x > 0 ? x - rect.x : Infinity, rect.x + rect.w < W ? rect.x + rect.w - x : Infinity,
          rect.y > 0 ? y - rect.y : Infinity, rect.y + rect.h < H ? rect.y + rect.h - y : Infinity);
        wt = Math.min(1, d / fe) * 4; // crop pass dominates where it is valid
      }
      const v = sample(m.conf, m.w, m.h, ((x - rect.x) / rect.w) * m.w - 0.5, ((y - rect.y) / rect.h) * m.h - 0.5);
      p[gy * gw + gx] += v * wt; wsum[gy * gw + gx] += wt;
    }
  });
  for (let i = 0; i < n; i++) p[i] = wsum[i] ? p[i] / wsum[i] : 0;

  // --- edge refinement: colour guided filter on the grid, applied at full resolution ---
  const ctx = src.getContext("2d", { willReadFrequently: true })!;
  const small = document.createElement("canvas");
  small.width = gw; small.height = gh;
  const sctx = small.getContext("2d", { willReadFrequently: true })!;
  sctx.imageSmoothingQuality = "high";
  sctx.drawImage(src, 0, 0, gw, gh);
  const sp = sctx.getImageData(0, 0, gw, gh).data;
  const rgb = [0, 1, 2].map((c) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = sp[i * 4 + c] / 255; return a; });
  const radius = Math.max(4, Math.round(Math.max(gw, gh) / 70));
  const [aR, aG, aB, bb] = guidedCoefficients(rgb, p, gw, gh, radius, 4e-4);

  // Foreground colour estimate near edges (blur of confidently-inside pixels) to remove background spill.
  const tmp = new Float32Array(n);
  const inside = new Float32Array(n);
  for (let i = 0; i < n; i++) inside[i] = p[i] > 0.92 ? 1 : 0;
  const rr = Math.max(3, Math.round(radius * 0.8));
  const wIn = boxMean(inside, gw, gh, rr, tmp, new Float32Array(n));
  const fg = rgb.map((ch) => { const pm = new Float32Array(n); for (let i = 0; i < n; i++) pm[i] = ch[i] * inside[i]; return boxMean(pm, gw, gh, rr, tmp, pm.slice()); });

  const img = ctx.getImageData(0, 0, W, H);
  const px = img.data;

  // --- brightness balance (based on the face) ---
  let sum = 0, cnt = 0;
  const fx0 = faceBox ? Math.max(0, Math.floor(faceBox.x)) : 0, fy0 = faceBox ? Math.max(0, Math.floor(faceBox.y)) : 0;
  const fx1 = faceBox ? Math.min(W, Math.ceil(faceBox.x + faceBox.w)) : W, fy1 = faceBox ? Math.min(H, Math.ceil(faceBox.y + faceBox.h)) : H;
  for (let y = fy0; y < fy1; y += 2) for (let x = fx0; x < fx1; x += 2) {
    const i = (y * W + x) * 4;
    if (sample(p, gw, gh, x * k - 0.5, y * k - 0.5) < 0.5) continue;
    sum += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]; cnt++;
  }
  const mean = cnt ? sum / cnt / 255 : 0.55;
  const gain = Math.min(1.35, Math.max(0.9, 0.58 / Math.max(mean, 0.05)));

  // --- apply alpha + spill removal + gain, track bounds ---
  // Bilinear lookup weights per column / row, computed once.
  const axis = (len: number, gl: number) => {
    const i0 = new Int32Array(len), i1 = new Int32Array(len), f = new Float32Array(len);
    for (let v = 0; v < len; v++) {
      const s = Math.min(gl - 1, Math.max(0, v * k - 0.5));
      i0[v] = s | 0; i1[v] = Math.min(gl - 1, i0[v] + 1); f[v] = s - i0[v];
    }
    return { i0, i1, f };
  };
  const ax = axis(W, gw), ay = axis(H, gh);
  const grids = [aR, aG, aB, bb, wIn, fg[0], fg[1], fg[2]];
  const v = new Float32Array(grids.length);
  let minX = W, minY = H, maxX = 0, maxY = 0;
  for (let y = 0; y < H; y++) {
    const r0 = ay.i0[y] * gw, r1 = ay.i1[y] * gw, fy = ay.f[y];
    for (let x = 0; x < W; x++) {
      const c0 = ax.i0[x], c1 = ax.i1[x], fx = ax.f[x];
      const w00 = (1 - fx) * (1 - fy), w01 = fx * (1 - fy), w10 = (1 - fx) * fy, w11 = fx * fy;
      for (let j = 0; j < 4; j++) { const g = grids[j]; v[j] = g[r0 + c0] * w00 + g[r0 + c1] * w01 + g[r1 + c0] * w10 + g[r1 + c1] * w11; }
      const i = (y * W + x) * 4;
      let R = px[i], G = px[i + 1], B = px[i + 2];
      const a = smooth(0.2, 0.8, (v[0] * R + v[1] * G + v[2] * B) / 255 + v[3]);
      if (a > 0 && a < 0.98) {
        for (let j = 4; j < 8; j++) { const g = grids[j]; v[j] = g[r0 + c0] * w00 + g[r0 + c1] * w01 + g[r1 + c0] * w10 + g[r1 + c1] * w11; }
        const wi = v[4];
        if (wi > 0.02) { // pull edge colours toward the nearby person colour (removes background spill)
          const t = (1 - a) * Math.min(1, wi * 4), s = 255 / wi;
          R += (v[5] * s - R) * t; G += (v[6] * s - G) * t; B += (v[7] * s - B) * t;
        }
      }
      px[i] = Math.min(255, R * gain); px[i + 1] = Math.min(255, G * gain); px[i + 2] = Math.min(255, B * gain);
      px[i + 3] = Math.round(a * 255);
      if (a > 0.1) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    }
  }
  ctx.putImageData(img, 0, 0);

  if (maxX <= minX || maxY <= minY) { minX = 0; minY = 0; maxX = W - 1; maxY = H - 1; }
  const pad = 8;
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(W - 1, maxX + pad); maxY = Math.min(H - 1, maxY + pad);

  const cut = document.createElement("canvas");
  cut.width = maxX - minX + 1; cut.height = maxY - minY + 1;
  cut.getContext("2d")!.drawImage(src, minX, minY, cut.width, cut.height, 0, 0, cut.width, cut.height);

  if (face) { face.eyeX -= minX; face.eyeY -= minY; }
  if (process.env.NODE_ENV !== "production" || location.search.includes("debug")) (window as unknown as { __cutout: HTMLCanvasElement }).__cutout = cut;
  return { cutout: cut, face, faceCount: det.length };
}
