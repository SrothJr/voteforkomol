// Anonymous usage events counted per day (see /api/stats). Add new ones here, plus a label in the admin dictionary.
export const statEvents = [
  "poster_save", "poster_share",
  "frame_save", "frame_facebook",
  "card_save", "card_share",
  "slip_save", "slip_share",
  "app_install",
  "voters_unlock", "voters_visit",
] as const;
export type StatEvent = (typeof statEvents)[number];

/** Events grouped by what was made, for the staff panel's day view. */
export const statGroups = [
  { id: "poster", events: [["poster_save", "save"], ["poster_share", "share"]] },
  { id: "frame", events: [["frame_save", "save"], ["frame_facebook", "facebook"]] },
  { id: "card", events: [["card_save", "save"], ["card_share", "share"]] },
  { id: "slip", events: [["slip_save", "save"], ["slip_share", "share"]] },
  { id: "app", events: [["app_install", "install"]] },
  { id: "voters", events: [["voters_unlock", "unlock"], ["voters_visit", "visit"]] },
] as const satisfies readonly { id: string; events: readonly (readonly [StatEvent, string])[] }[];

/** Today's date in Bangladesh (UTC+6, no DST) as YYYY-MM-DD. */
export function dhakaDay(ms = Date.now()): string {
  return new Date(ms + 6 * 3600_000).toISOString().slice(0, 10);
}
