// Browser helpers for the voter list page.
import { toBnDigits } from "@/lib/site";

export type Got<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

/** fetch JSON; errors come back as short codes ("locked", "rate_limited", "network", …). */
export async function getJson<T>(url: string, init?: RequestInit): Promise<Got<T>> {
  try {
    const res = await fetch(url, { cache: "no-store", ...init });
    const body = (await res.json().catch(() => ({}))) as { error?: unknown };
    if (res.ok) return { ok: true, data: body as T };
    return { ok: false, status: res.status, error: typeof body?.error === "string" ? body.error : "generic" };
  } catch {
    return { ok: false, status: 0, error: "network" };
  }
}

export function postJson<T>(url: string, body: unknown) {
  return getJson<T>(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
}

/** Numbers as people write them: 39,916 / ৩৯,৯১৬. */
export function makeNum(lang: "bn" | "en") {
  return (v: number | string) => {
    const s = typeof v === "number" ? v.toLocaleString("en-IN") : v;
    return lang === "bn" ? toBnDigits(s) : s;
  };
}

/** "{n} left" style templates. */
export function fill(text: string, values: Record<string, string>) {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");
}

/** Age in whole years on the given day. */
export function ageOn(dob: string, day = new Date()): number {
  const [y, m, d] = dob.split("-").map(Number);
  let age = day.getFullYear() - y;
  if (day.getMonth() + 1 < m || (day.getMonth() + 1 === m && day.getDate() < d)) age--;
  return age;
}

/** Typed Bangla digits → ASCII, for ward and area numbers. */
export const asciiDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
