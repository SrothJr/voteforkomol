"use client";
import type { StatEvent } from "./events";

/**
 * Count one anonymous use (fire and forget, never blocks or fails the UI).
 * Sends only the event name: no photo, name, device code or anything personal.
 */
export function track(event: StatEvent) {
  try {
    const body = JSON.stringify({ event });
    if (navigator.sendBeacon?.("/api/stats", new Blob([body], { type: "application/json" }))) return;
    void fetch("/api/stats", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  } catch { /* ignore */ }
}
