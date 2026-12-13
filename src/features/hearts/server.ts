import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { komolHearts, komolPosts, supporterHearts, supporterPosts } from "@/db/schema";

export const HeartBody = z.object({
  kind: z.enum(["komol", "supporter"]),
  id: z.number().int().positive(),
  /** random code made by the browser (see ./device.ts) — not linked to a person */
  device: z.string().regex(/^[0-9a-f]{32}$/),
  on: z.boolean(),
});

/**
 * Give or take back this device's heart. Returns the new total, or null when the post isn't public.
 * The total is kept on the post (lists stay cheap to read) and only moves when a heart row really was added/removed,
 * so a device can never take away someone else's heart.
 */
export async function setHeart(db: Db, { kind, id, device, on }: z.infer<typeof HeartBody>): Promise<number | null> {
  const posts = kind === "komol" ? komolPosts : supporterPosts;
  const hearts = kind === "komol" ? komolHearts : supporterHearts;
  const isPublic = kind === "komol" ? eq(komolPosts.published, true) : eq(supporterPosts.status, "approved");

  const [post] = await db.select({ hearts: posts.hearts }).from(posts).where(and(eq(posts.id, id), isPublic)).limit(1);
  if (!post) return null;
  const changed = on
    ? await db.insert(hearts).values({ postId: id, device }).onConflictDoNothing().returning({ postId: hearts.postId })
    : await db.delete(hearts).where(and(eq(hearts.postId, id), eq(hearts.device, device))).returning({ postId: hearts.postId });
  if (!changed.length) return post.hearts;
  const [row] = await db.update(posts).set({ hearts: sql`max(0, ${posts.hearts} + ${on ? 1 : -1})` })
    .where(eq(posts.id, id)).returning({ hearts: posts.hearts });
  return row?.hearts ?? null;
}
