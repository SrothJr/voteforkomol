"use client";

// No login: a random code in this browser stands for "one visitor", so a second tap takes the heart back instead of
// adding another. Not IP-based on purpose: whole neighbourhoods share one mobile-carrier IP in Bangladesh.

const DEVICE = "komol.device";
const MINE = "komol.hearts";
/** The feeds are cached for 60 s, so right after a tap our own number is newer than the feed's. */
const FRESH_MS = 90_000;

export type HeartKind = "komol" | "supporter";
/** What this browser last did with a post: total right after the tap, and when. */
type Mark = { on: boolean; n: number; at: number };

let memoryId: string | null = null; // private mode: localStorage may be blocked
export function deviceId(): string {
  try { const v = localStorage.getItem(DEVICE); if (v && /^[0-9a-f]{32}$/.test(v)) return v; } catch { /* blocked */ }
  // getRandomValues, not randomUUID: that one is missing on plain-http LAN testing and old phones
  memoryId ??= Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  try { localStorage.setItem(DEVICE, memoryId); } catch { /* blocked */ }
  return memoryId;
}

function marks(): Record<string, Mark> {
  try { return (JSON.parse(localStorage.getItem(MINE) ?? "{}") as Record<string, Mark>) ?? {}; } catch { return {}; }
}

/** This browser's heart on a post, with the total to show. */
export function readHeart(kind: HeartKind, id: number, feedTotal: number): { on: boolean; total: number } {
  const m = marks()[`${kind}:${id}`];
  if (!m) return { on: false, total: feedTotal };
  const total = Date.now() - m.at < FRESH_MS ? m.n : feedTotal;
  return { on: m.on, total: m.on ? Math.max(1, total) : total };
}

export function saveHeart(kind: HeartKind, id: number, on: boolean, total: number) {
  try { localStorage.setItem(MINE, JSON.stringify({ ...marks(), [`${kind}:${id}`]: { on, n: total, at: Date.now() } satisfies Mark })); }
  catch { /* blocked or full: the heart still counts, this browser just won't remember it */ }
}
