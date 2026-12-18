import "server-only";
import { and, eq, gte, lt, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { voterAreas, voters } from "@/db/schema";
import { firstWordKey, nameKey } from "./search-key";
import { SEARCH_LIMITS, type Relaxed, type VoterResult } from "./types";

const optionalText = z.string().trim().max(SEARCH_LIMITS.input).optional().transform((v) => v || undefined);
const toAscii = (v: unknown) => (typeof v === "string" ? v.trim().replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))) : v);

export const SearchInput = z.object({
  name: z.string().trim().min(1).max(SEARCH_LIMITS.input),
  father: z.string().trim().min(1).max(SEARCH_LIMITS.input),
  // optional, to narrow down
  mother: optionalText,
  ward: z.preprocess((v) => (v === "" || v === null ? undefined : toAscii(v)), z.coerce.number().int().min(1).max(9).optional()),
  year: z.preprocess((v) => (v === "" || v === null ? undefined : toAscii(v)), z.coerce.number().int().min(1900).max(2015).optional()),
  bari: optionalText,
});
export type SearchFields = z.infer<typeof SearchInput>;

export type SearchOutcome =
  | { ok: true; results: VoterResult[]; more: boolean; relaxed: Relaxed[] }
  | { ok: false; error: "not_bangla" | "too_short" };

const BANGLA_LETTER = /[\u0985-\u09B9\u09DC-\u09DF]/;

type Hard = { ward?: number; year?: number };

/**
 * Candidates whose keys start with the typed keys (prefix range on the covering index). Ward and birth year
 * are applied in SQL so the SEARCH_LIMITS.scan cut-off never hides the right person behind namesakes.
 */
async function candidates(db: Db, nk: string, fk: string, hard: Hard) {
  const where: SQL[] = [
    gte(voters.nameKey, nk), lt(voters.nameKey, nk + "\uffff"),
    gte(voters.fatherKey, fk), lt(voters.fatherKey, fk + "\uffff"),
  ];
  if (hard.ward) where.push(eq(voterAreas.ward, hard.ward));
  if (hard.year) where.push(gte(voters.dob, `${hard.year}-01-01`), lt(voters.dob, `${hard.year + 1}-01-01`));
  return db.select({
    voterNo: voters.voterNo, name: voters.name, father: voters.father, mother: voters.mother,
    occupation: voters.occupation, dob: voters.dob, address: voters.address, gender: voters.gender, serial: voters.serial,
    nameKey: voters.nameKey, fatherKey: voters.fatherKey,
    areaCode: voterAreas.code, areaName: voterAreas.name, ward: voterAreas.ward,
  })
    .from(voters)
    .innerJoin(voterAreas, eq(voterAreas.code, voters.areaCode))
    .where(and(...where))
    .limit(SEARCH_LIMITS.scan);
}
type Row = Awaited<ReturnType<typeof candidates>>[number];

/** Name + father (with the first-word fallback) under the given hard filters. */
async function byNames(db: Db, name: string, nk: string, fk: string, hard: Hard) {
  let rows = await candidates(db, nk, fk, hard);
  let usedKey = nk;
  if (rows.length === 0) {
    const first = firstWordKey(name);
    if (first !== nk && [...first].length >= SEARCH_LIMITS.minKey) {
      rows = await candidates(db, first, fk, hard);
      usedKey = first;
    }
  }
  return { rows, usedKey };
}

/** Edit distance (keys are short: ≤ ~20 letters). */
function distance(a: string, b: string): number {
  const x = [...a], y = [...b];
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[y.length];
}

/** Typed mother's name matches the listed one: same start, or at most ~1 slip per 4 letters. */
function motherMatches(listed: string, typedKey: string): boolean {
  const k = nameKey(listed);
  if (k.startsWith(typedKey) || typedKey.startsWith(k)) return true;
  return distance(k, typedKey) <= Math.max(1, Math.floor([...typedKey].length / 4));
}

/** "তৈতয়া বাড়ী" → key of "তৈতয়া" (the word বাড়ি itself is in almost every address). */
function bariKey(bari: string): string {
  return nameKey(bari.split(/\s+/).filter((w) => !/^বা[ড়র][িী]র?$|^বাড়ি?র?$/.test(w.normalize("NFC"))).join(" "));
}

/**
 * Name + father's name search, narrowed by optional mother, ward, birth year and bari name.
 * Spelling-tolerant (search-key.ts); exact key matches rank first. An optional detail that matches nobody is
 * dropped again (reported in `relaxed`) instead of returning nothing. Never logs or stores the input.
 */
export async function searchVoters(db: Db, f: SearchFields): Promise<SearchOutcome> {
  if (!BANGLA_LETTER.test(f.name) || !BANGLA_LETTER.test(f.father)) return { ok: false, error: "not_bangla" };
  if ((f.mother && !BANGLA_LETTER.test(f.mother)) || (f.bari && !BANGLA_LETTER.test(f.bari))) return { ok: false, error: "not_bangla" };
  const nk = nameKey(f.name), fk = nameKey(f.father);
  if ([...nk].length < SEARCH_LIMITS.minKey || [...fk].length < SEARCH_LIMITS.minKey) return { ok: false, error: "too_short" };

  const relaxed: Relaxed[] = [];
  const hard: Hard = { ward: f.ward, year: f.year };
  let { rows, usedKey } = await byNames(db, f.name, nk, fk, hard);
  if (rows.length === 0 && (hard.ward || hard.year)) {
    ({ rows, usedKey } = await byNames(db, f.name, nk, fk, {}));
    if (rows.length) {
      if (hard.ward) relaxed.push("ward");
      if (hard.year) relaxed.push("year");
    }
  }

  // soft filters: keep only matching rows if any match, otherwise say that detail did not match
  const mk = f.mother ? nameKey(f.mother) : "";
  if (mk && rows.length) {
    const m = rows.filter((r) => motherMatches(r.mother, mk));
    if (m.length) rows = m; else relaxed.push("mother");
  }
  const bk = f.bari ? bariKey(f.bari) : "";
  if ([...bk].length >= SEARCH_LIMITS.minKey && rows.length) {
    const m = rows.filter((r) => nameKey(r.address).includes(bk));
    if (m.length) rows = m; else relaxed.push("bari");
  }

  const score = (r: Row) =>
    (r.nameKey === usedKey ? 4 : 0) + (r.fatherKey === fk ? 2 : 0)
    - Math.abs(r.nameKey.length - usedKey.length) * 0.05 - Math.abs(r.fatherKey.length - fk.length) * 0.05;
  rows.sort((a, b) => score(b) - score(a));

  const results: VoterResult[] = rows.slice(0, SEARCH_LIMITS.results).map((r) => ({
    voterNo: String(r.voterNo), name: r.name, father: r.father, mother: r.mother, occupation: r.occupation,
    dob: r.dob, address: r.address, gender: r.gender, serial: r.serial,
    area: { code: r.areaCode, name: r.areaName, ward: r.ward },
  }));
  return { ok: true, results, more: rows.length > SEARCH_LIMITS.results, relaxed };
}
