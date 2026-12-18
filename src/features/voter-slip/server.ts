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
  // optional, to narrow down (father's name helps most)
  father: optionalText,
  gender: z.enum(["male", "female"]).optional().or(z.literal("").transform(() => undefined)),
  mother: optionalText,
  ward: z.preprocess((v) => (v === "" || v === null ? undefined : toAscii(v)), z.coerce.number().int().min(1).max(9).optional()),
  year: z.preprocess((v) => (v === "" || v === null ? undefined : toAscii(v)), z.coerce.number().int().min(1900).max(2015).optional()),
  bari: optionalText,
});
export type SearchFields = z.infer<typeof SearchInput>;

export type SearchOutcome =
  | { ok: true; results: VoterResult[]; more: boolean; excluded: { count: number; by: Relaxed[] } }
  | { ok: false; error: "too_short" };

type Hard = { ward?: number; year?: number; gender?: "male" | "female" };

/**
 * Candidates whose keys start with the typed keys (prefix range on the covering index). Ward and birth year
 * are applied in SQL so the SEARCH_LIMITS.scan cut-off never hides the right person behind namesakes.
 */
async function candidates(db: Db, nk: string, fk: string, hard: Hard, scan: number = SEARCH_LIMITS.scan) {
  const where: SQL[] = [gte(voters.nameKey, nk), lt(voters.nameKey, nk + "\uffff")];
  if (fk) where.push(gte(voters.fatherKey, fk), lt(voters.fatherKey, fk + "\uffff"));
  if (hard.gender) where.push(eq(voters.gender, hard.gender));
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
    .limit(scan);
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

/** "তৈতয়া বাড়ী" / "Toitoya Bari" → key of the name only (the word বাড়ি itself is in almost every address). */
function bariKey(bari: string): string {
  const isBariWord = (w: string) => /^বা[ড়র][িী]র?$|^বাড়ি?র?$/.test(w.normalize("NFC")) || /^ba[rd]+[iy]e?r?$/i.test(w);
  return nameKey(bari.split(/\s+/).filter((w) => !isBariWord(w)).join(" "));
}

/** Smallest edit distance between the typed key and the start of a listed key (typed may be shorter: "তানভীর" ↔ "তানবীর আলম"). */
function nameDistance(listed: string, typed: string): number {
  const l = [...listed], n = [...typed].length;
  let best = Infinity;
  for (let len = Math.max(1, n - 1); len <= Math.min(l.length, n + 1); len++) best = Math.min(best, distance(l.slice(0, len).join(""), typed));
  return best;
}
const allowedSlips = (key: string) => Math.max(1, Math.floor([...key].length / 4));

/**
 * Name search (father's name optional but recommended), narrowed by optional gender, mother, ward, birth year and bari name.
 *  1. names starting with the typed keys (spelling-tolerant keys, search-key.ts), then the first word of the name only;
 *  2. nobody → close spellings: same father, name 1–2 letters off (same first two letters; reads ≤ SEARCH_LIMITS.fuzzyScan rows);
 * Optional details are strict: a person must match all of them. People who match only name + father are counted
 * in `excluded` (not shown), so the page can say which detail ruled them out. Never logs or stores the input.
 */
export async function searchVoters(db: Db, f: SearchFields): Promise<SearchOutcome> {
  const nk = nameKey(f.name), fk = f.father ? nameKey(f.father) : "";
  if ([...nk].length < SEARCH_LIMITS.minKey || (f.father && [...fk].length < SEARCH_LIMITS.minKey)) return { ok: false, error: "too_short" };

  const hard: Hard = { ward: f.ward, year: f.year, gender: f.gender };
  const mk = f.mother ? nameKey(f.mother) : "";
  const bk = f.bari ? bariKey(f.bari) : "";
  const useBari = [...bk].length >= SEARCH_LIMITS.minKey;
  const soft = (r: Row) => (!mk || motherMatches(r.mother, mk)) && (!useBari || nameKey(r.address).includes(bk));

  let { rows, usedKey } = await byNames(db, f.name, nk, fk, hard);
  rows = rows.filter(soft);
  let fuzzy = false;
  if (rows.length === 0 && fk && [...nk].length >= 3) { // without a father's name, near spellings would be too many
    const near = await candidates(db, [...nk].slice(0, 2).join(""), fk, hard, SEARCH_LIMITS.fuzzyScan);
    rows = near.filter((r) => nameDistance(r.nameKey, nk) <= allowedSlips(nk)).filter(soft);
    usedKey = nk;
    fuzzy = rows.length > 0;
  }

  // nobody: did the optional details rule people out? (count only — they are not shown)
  const excluded = { count: 0, by: [] as Relaxed[] };
  const hasDetails = !!(hard.ward || hard.year || hard.gender || mk || useBari);
  if (rows.length === 0 && hasDetails) {
    const plain = (await byNames(db, f.name, nk, fk, {})).rows;
    excluded.count = plain.length;
    if (plain.length) {
      if (hard.ward && !plain.some((r) => r.ward === hard.ward)) excluded.by.push("ward");
      if (hard.year && !plain.some((r) => r.dob.startsWith(`${hard.year}-`))) excluded.by.push("year");
      if (hard.gender && !plain.some((r) => r.gender === hard.gender)) excluded.by.push("gender");
      if (mk && !plain.some((r) => motherMatches(r.mother, mk))) excluded.by.push("mother");
      if (useBari && !plain.some((r) => nameKey(r.address).includes(bk))) excluded.by.push("bari");
    }
  }

  const score = (r: Row) =>
    (r.nameKey === usedKey ? 4 : 0) + (fk && r.fatherKey === fk ? 2 : 0) - (fuzzy ? nameDistance(r.nameKey, nk) : 0)
    - Math.abs(r.nameKey.length - usedKey.length) * 0.05 - (fk ? Math.abs(r.fatherKey.length - fk.length) * 0.05 : 0);
  rows.sort((a, b) => score(b) - score(a));

  const results: VoterResult[] = rows.slice(0, SEARCH_LIMITS.results).map((r) => ({
    voterNo: String(r.voterNo), name: r.name, father: r.father, mother: r.mother, occupation: r.occupation,
    dob: r.dob, address: r.address, gender: r.gender, serial: r.serial,
    area: { code: r.areaCode, name: r.areaName, ward: r.ward },
  }));
  return { ok: true, results, more: rows.length > SEARCH_LIMITS.results, excluded };
}
