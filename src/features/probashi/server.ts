import "server-only";
import { and, count, countDistinct, desc, eq, lt } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { probashiSignatures as sig } from "@/db/schema";
import { isCountry } from "./countries";
import { PROBASHI_LIMITS as L, countWords, type SignaturePage, type SignatureStatus } from "./types";

const line = (max: number) => z.string().trim().min(1).max(max);

export const SignatureFields = z.object({
  name: line(L.name),
  country: z.string().refine(isCountry),
  ward: z.coerce.number().int().min(1).max(9),
  bari: line(L.bari),
  message: line(L.message).refine((m) => { const n = countWords(m); return n >= L.minWords && n <= L.maxWords; }),
});

export const SignatureQuery = z.object({
  cursor: z.coerce.number().int().positive().optional(),
});

/** Newest first, keyset pages. Never selects the IP hash. */
export async function listSignatures(db: Db, status: SignatureStatus, o: { cursor?: number; limit: number }): Promise<SignaturePage> {
  const rows = await db.select({
    id: sig.id, name: sig.name, country: sig.country, ward: sig.ward, bari: sig.bari,
    message: sig.message, createdAt: sig.createdAt, photoId: sig.photoId,
  }).from(sig)
    .where(and(eq(sig.status, status), o.cursor ? lt(sig.id, o.cursor) : undefined))
    .orderBy(desc(sig.id)).limit(o.limit + 1);
  const items = rows.slice(0, o.limit);
  return { items, next: rows.length > o.limit ? items[items.length - 1].id : null };
}

export async function signatureTotals(db: Db, status: SignatureStatus) {
  const [r] = await db.select({ total: count(), countries: countDistinct(sig.country) }).from(sig).where(eq(sig.status, status));
  return { total: r?.total ?? 0, countries: r?.countries ?? 0 };
}
