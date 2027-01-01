// Photocard designs for Komol's messages and supporters' posts. The drawing code is in templates.ts (loaded only when a card is made);
// this small list is what the page itself needs to show the choices.
// The little pictures in public/img/photocard/ (<id>.webp, s-<id>.webp for supporters) are real cards, re-export them when a design changes.

import { symbol } from "@/features/symbol/symbols";

export const templateIds = ["photo", "news", "emerald", "sun", "flag", "red", "paper"] as const;
export type TemplateId = (typeof templateIds)[number];

/** "photo" shows the post's own picture, so it only exists for posts that have one. */
export const templatesFor = (hasPhoto: boolean) => templateIds.filter((id) => hasPhoto || id !== "photo");

/** Supporters only have a small portrait, so there is no "photo" design for them. */
export type SupporterTemplateId = Exclude<TemplateId, "photo">;
export const supporterTemplates = templateIds.filter((id): id is SupporterTemplateId => id !== "photo");

/** Komol's posts with a picture start with it; all others take turns so the feed doesn't look repetitive. */
export const defaultTemplate = (postId: number, ids: readonly TemplateId[]): TemplateId =>
  ids.includes("photo") ? "photo" : ids[postId % ids.length];

/** One set per election symbol (in a folder named after it), plus the plain set for "no symbol". */
export const thumbUrl = (id: TemplateId, kind: "komol" | "supporter") => `/img/photocard/${symbol ? `${symbol.id}/` : ""}${kind === "supporter" ? "s-" : ""}${id}.webp`;
