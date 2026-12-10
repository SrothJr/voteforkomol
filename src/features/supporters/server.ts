import "server-only";
import { and, count, desc, eq, lt } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { images, supporterPosts } from "@/db/schema";
import { SUPPORTER_LIMITS as L, type StaffSupporterPost } from "./types";

const opt = (max: number) =>
  z.string().trim().max(max).nullish().transform((v) => (v ? v : null)); // "" / null / missing → null

/** Text fields shared by the public form and the moderators' edit. */
export const SupporterFields = z.object({
  name: z.string().trim().min(1).max(L.name),
  message: z.string().trim().min(1).max(L.message),
  ward: z.union([z.literal(""), z.null(), z.coerce.number().int().min(1).max(9)]).optional().transform((v) => (v ? v : null)),
  bari: opt(L.field),
  village: opt(L.field),
  profession: opt(L.field),
});

export const SupporterPageQuery = z.object({
  cursor: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(10).default(10),
});

type Status = "pending" | "approved" | "rejected";

/** Keyset-paginated list by status (newest first). Never selects image bytes or the IP hash. */
export async function listSupporterPosts(db: Db, status: Status, opts: { cursor?: number; limit: number }) {
  const rows = await db
    .select({
      id: supporterPosts.id, name: supporterPosts.name, ward: supporterPosts.ward, bari: supporterPosts.bari,
      village: supporterPosts.village, profession: supporterPosts.profession, message: supporterPosts.message,
      createdAt: supporterPosts.createdAt, status: supporterPosts.status,
      photoId: images.id, width: images.width, height: images.height,
    })
    .from(supporterPosts)
    .leftJoin(images, eq(images.id, supporterPosts.photoId))
    .where(and(eq(supporterPosts.status, status), opts.cursor ? lt(supporterPosts.id, opts.cursor) : undefined))
    .orderBy(desc(supporterPosts.id))
    .limit(opts.limit + 1);
  const page = rows.slice(0, opts.limit);
  const posts: StaffSupporterPost[] = page.map(({ photoId, width, height, ...r }) => ({
    ...r, photo: photoId ? { id: photoId, width: width!, height: height! } : null,
  }));
  return { posts, next: rows.length > opts.limit ? page[page.length - 1].id : null };
}

export async function countPending(db: Db): Promise<number> {
  const [r] = await db.select({ n: count() }).from(supporterPosts).where(eq(supporterPosts.status, "pending"));
  return r?.n ?? 0;
}
