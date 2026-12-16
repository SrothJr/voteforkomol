// Anonymous usage events counted per day (see /api/stats). Add new ones here, plus a label in the admin dictionary.
export const statEvents = [
  "poster_save", "poster_share",
  "frame_save", "frame_facebook",
  "card_save", "card_share",
  "app_install",
] as const;
export type StatEvent = (typeof statEvents)[number];

/** Today's date in Bangladesh (UTC+6, no DST) as YYYY-MM-DD. */
export function dhakaDay(ms = Date.now()): string {
  return new Date(ms + 6 * 3600_000).toISOString().slice(0, 10);
}
