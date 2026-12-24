"use client";

// Shrink a photo on the phone before upload (keeps D1 tiny and uploads fast on 3G).
// WebP where the browser can encode it, JPEG otherwise (older iOS Safari) — the server accepts both.

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

async function decode(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/** Draw `src` (scaled to fit maxSide) and encode under maxBytes. Throws "too_large" / "not_image". */
export async function encodeCanvas(canvas: HTMLCanvasElement, maxBytes: number): Promise<Blob> {
  for (const q of [0.85, 0.75, 0.65, 0.55]) {
    let blob = await toBlob(canvas, "image/webp", q);
    if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", q);
    if (blob && blob.size <= maxBytes) return blob;
  }
  throw new Error("too_large");
}

export async function resizeImage(file: Blob, maxSide: number, maxBytes: number): Promise<Blob> {
  let img: ImageBitmap | HTMLImageElement;
  try { img = await decode(file); } catch { throw new Error("not_image"); }
  const w0 = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
  const h0 = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
  const scale = Math.min(1, maxSide / Math.max(w0, h0));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w0 * scale));
  canvas.height = Math.max(1, Math.round(h0 * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  if ("close" in img) img.close();
  return encodeCanvas(canvas, maxBytes);
}

/** Limits matching src/db/images.ts (server rejects anything bigger). */
export const uploadLimits = {
  post: { maxSide: 1280, maxBytes: 650_000 },
  avatar: { maxSide: 400, maxBytes: 280_000 },
  probashi: { maxSide: 600, maxBytes: 280_000 }, // sharper: also used in the pictures for social media
} as const;
