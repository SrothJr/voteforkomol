import "server-only";
import { and, desc, eq, lt } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { images, komolPosts } from "@/db/schema";

export const KOMOL_BODY_MAX = 5000;

/** Same shape as KomolPost in ./types.ts (client). */
export type KomolPostDto = {
  id: number;
  body: string;
  kind: "message" | "speech";
  published: boolean;
  createdAt: number;
  photo: { id: string; width: number; height: number } | null;
};

/** Newest first, keyset-paginated by id. Never selects image bytes. */
export async function listKomolPosts(db: Db, opts: { cursor?: number; limit: number; includeHidden: boolean }) {
  const where = and(
    opts.includeHidden ? undefined : eq(komolPosts.published, true),
    opts.cursor ? lt(komolPosts.id, opts.cursor) : undefined,
  );
  const rows = await db
    .select({
      id: komolPosts.id, body: komolPosts.body, kind: komolPosts.kind, published: komolPosts.published,
      createdAt: komolPosts.createdAt, photoId: images.id, width: images.width, height: images.height,
    })
    .from(komolPosts)
    .leftJoin(images, eq(images.id, komolPosts.photoId))
    .where(where)
    .orderBy(desc(komolPosts.id))
    .limit(opts.limit + 1);
  const page = rows.slice(0, opts.limit);
  const posts: KomolPostDto[] = page.map((r) => ({
    id: r.id, body: r.body, kind: r.kind, published: r.published, createdAt: r.createdAt,
    photo: r.photoId ? { id: r.photoId, width: r.width!, height: r.height! } : null,
  }));
  return { posts, next: rows.length > opts.limit ? page[page.length - 1].id : null };
}

export const PageQuery = z.object({
  cursor: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(10).default(10),
});

/** Multipart fields for create/edit (photo handled separately). */
export const PostFields = z.object({
  body: z.string().trim().min(1).max(KOMOL_BODY_MAX),
  kind: z.enum(["message", "speech"]).default("message"),
  published: z.enum(["0", "1"]).default("1").transform((v) => v === "1"),
});
