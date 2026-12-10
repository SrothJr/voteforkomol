import "server-only";
import { eq } from "drizzle-orm";
import type { Db } from "./client";
import { images } from "./schema";
import { randomId } from "@/lib/crypto";
import { sniffImage } from "@/lib/image-sniff";

// The ONLY place that touches stored photo bytes. Today: blobs in D1 (free plan, no R2).
// To move to R2 or a VPS disk later, change this file only.

/** Images are resized on the phone before upload; these caps reject anything else. */
export const imageLimits = {
  avatar: { maxBytes: 300_000, maxSide: 600 }, // supporter photo (client sends 400×400)
  post: { maxBytes: 700_000, maxSide: 1600 }, // Komol post photo (client sends ≤1280px)
} as const;
export type ImageKind = keyof typeof imageLimits;

export type PutImageResult =
  | { ok: true; id: string }
  | { ok: false; error: "too_large" | "not_image" | "too_big_dimensions" };

export async function putImage(db: Db, bytes: Uint8Array, kind: ImageKind, isPublic: boolean): Promise<PutImageResult> {
  const lim = imageLimits[kind];
  if (bytes.byteLength > lim.maxBytes) return { ok: false, error: "too_large" };
  const info = sniffImage(bytes);
  if (!info) return { ok: false, error: "not_image" };
  if (info.width > lim.maxSide || info.height > lim.maxSide) return { ok: false, error: "too_big_dimensions" };
  const id = randomId();
  await db.insert(images).values({
    id, mime: info.mime, width: info.width, height: info.height, bytes: Buffer.from(bytes), isPublic,
  });
  return { ok: true, id };
}

export async function getImage(db: Db, id: string) {
  const [row] = await db.select().from(images).where(eq(images.id, id)).limit(1);
  return row ?? null;
}

export async function setImagePublic(db: Db, id: string, isPublic: boolean) {
  await db.update(images).set({ isPublic }).where(eq(images.id, id));
}

export async function deleteImage(db: Db, id: string) {
  await db.delete(images).where(eq(images.id, id));
}
