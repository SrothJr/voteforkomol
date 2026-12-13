import "server-only";
import { and, count, desc, eq, isNotNull, isNull, lt, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { z } from "zod";
import type { Db } from "@/db/client";
import { images, staff, supporterPosts } from "@/db/schema";
import { MAX_PINNED, SUPPORTER_LIMITS as L, type StaffRef, type StaffSupporterPost } from "./types";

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

const reviewer = alias(staff, "reviewer");
const pinner = alias(staff, "pinner");
const staffRef = (name: string | null, email: string | null): StaffRef | null => (name && email ? { name, email } : null);

/**
 * Keyset-paginated list by status, newest first. Never selects image bytes or the IP hash.
 * Approved posts: pinned ones come first (latest pin first, all on the first page), then the rest newest first.
 * `withStaff` (admins only) adds who approved/rejected and who pinned.
 */
export async function listSupporterPosts(db: Db, status: Status, opts: { cursor?: number; limit: number; withStaff?: boolean }) {
  // Staff joins only for admins: on the public wall they would just cost D1 row reads.
  const none = sql<string | null>`null`;
  const query = (where: SQL | undefined, order: SQL[], limit: number) => {
    const q = db
      .select({
        id: supporterPosts.id, name: supporterPosts.name, ward: supporterPosts.ward, bari: supporterPosts.bari,
        village: supporterPosts.village, profession: supporterPosts.profession, message: supporterPosts.message,
        createdAt: supporterPosts.createdAt, hearts: supporterPosts.hearts, status: supporterPosts.status, pinnedAt: supporterPosts.pinnedAt,
        photoId: images.id, width: images.width, height: images.height,
        reviewerName: opts.withStaff ? reviewer.name : none, reviewerEmail: opts.withStaff ? reviewer.email : none,
        pinnerName: opts.withStaff ? pinner.name : none, pinnerEmail: opts.withStaff ? pinner.email : none,
      })
      .from(supporterPosts)
      .leftJoin(images, eq(images.id, supporterPosts.photoId))
      .$dynamic();
    const joined = opts.withStaff
      ? q.leftJoin(reviewer, eq(reviewer.id, supporterPosts.reviewedBy)).leftJoin(pinner, eq(pinner.id, supporterPosts.pinnedBy))
      : q;
    return joined.where(where).orderBy(...order).limit(limit);
  };

  const pinFirst = status === "approved";
  const [pinned, rows] = await Promise.all([
    pinFirst && !opts.cursor
      ? query(and(eq(supporterPosts.status, status), isNotNull(supporterPosts.pinnedAt)), [desc(supporterPosts.pinnedAt)], MAX_PINNED)
      : Promise.resolve([]),
    query(and(
      eq(supporterPosts.status, status),
      pinFirst ? isNull(supporterPosts.pinnedAt) : undefined,
      opts.cursor ? lt(supporterPosts.id, opts.cursor) : undefined,
    ), [desc(supporterPosts.id)], opts.limit + 1),
  ]);
  const page = rows.slice(0, opts.limit);
  const posts: StaffSupporterPost[] = [...pinned, ...page].map((r) => ({
    id: r.id, name: r.name, ward: r.ward, bari: r.bari, village: r.village, profession: r.profession,
    message: r.message, createdAt: r.createdAt, hearts: r.hearts, status: r.status, pinned: r.pinnedAt !== null,
    photo: r.photoId ? { id: r.photoId, width: r.width!, height: r.height! } : null,
    ...(opts.withStaff ? { reviewer: staffRef(r.reviewerName, r.reviewerEmail), pinner: staffRef(r.pinnerName, r.pinnerEmail) } : {}),
  }));
  return { posts, next: rows.length > opts.limit ? page[page.length - 1].id : null };
}

export async function countPinned(db: Db): Promise<number> {
  const [r] = await db.select({ n: count() }).from(supporterPosts)
    .where(and(eq(supporterPosts.status, "approved"), isNotNull(supporterPosts.pinnedAt)));
  return r?.n ?? 0;
}

export async function countPending(db: Db): Promise<number> {
  const [r] = await db.select({ n: count() }).from(supporterPosts).where(eq(supporterPosts.status, "pending"));
  return r?.n ?? 0;
}
