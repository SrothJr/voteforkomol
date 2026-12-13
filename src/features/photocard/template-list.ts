// Photocard designs for Komol's messages. The drawing code is in templates.ts (loaded only when a card is made);
// this small list is what the page itself needs to show the choices.
// The little pictures in public/img/photocard/<id>.webp are real cards, re-export them when a design changes.

export const templateIds = ["photo", "news", "emerald", "sun", "flag", "red", "paper"] as const;
export type TemplateId = (typeof templateIds)[number];

/** "photo" shows the post's own picture, so it only exists for posts that have one. */
export const templatesFor = (hasPhoto: boolean) => templateIds.filter((id) => hasPhoto || id !== "photo");

/** Posts with a picture start with it; the others take turns so the feed doesn't look repetitive. */
export function defaultTemplate(postId: number, hasPhoto: boolean): TemplateId {
  if (hasPhoto) return "photo";
  const list = templatesFor(false);
  return list[postId % list.length];
}

export const thumbUrl = (id: TemplateId) => `/img/photocard/${id}.webp`;
