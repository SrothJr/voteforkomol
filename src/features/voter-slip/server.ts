import "server-only";
import { and, eq, gte, lt } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { voterAreas, voters } from "@/db/schema";
import { firstWordKey, nameKey } from "./search-key";
import { SEARCH_LIMITS, type VoterResult } from "./types";

export const SearchInput = z.object({
  name: z.string().trim().min(1).max(SEARCH_LIMITS.input),
  father: z.string().trim().min(1).max(SEARCH_LIMITS.input),
});

export type SearchOutcome =
  | { ok: true; results: VoterResult[]; more: boolean }
  | { ok: false; error: "not_bangla" | "too_short" };

const BANGLA_LETTER = /[\u0985-\u09B9\u09DC-\u09DF]/;

/** Candidates whose keys start with the typed keys (prefix range → covering index, bounded by SEARCH_LIMITS.scan). */
async function candidates(db: Db, nk: string, fk: string) {
  return db.select({
    voterNo: voters.voterNo, name: voters.name, father: voters.father, mother: voters.mother,
    occupation: voters.occupation, dob: voters.dob, address: voters.address, gender: voters.gender, serial: voters.serial,
    nameKey: voters.nameKey, fatherKey: voters.fatherKey,
    areaCode: voterAreas.code, areaName: voterAreas.name, ward: voterAreas.ward,
  })
    .from(voters)
    .innerJoin(voterAreas, eq(voterAreas.code, voters.areaCode))
    .where(and(
      gte(voters.nameKey, nk), lt(voters.nameKey, nk + "\uffff"),
      gte(voters.fatherKey, fk), lt(voters.fatherKey, fk + "\uffff"),
    ))
    .limit(SEARCH_LIMITS.scan);
}

/**
 * Name + father's name search. Spelling-tolerant (see search-key.ts); exact key matches rank first.
 * If the full name finds nobody, retries with the first word of the name ("রত্না বেগম" ↔ "রত্না আক্তার").
 * Never logs or stores the input.
 */
export async function searchVoters(db: Db, name: string, father: string): Promise<SearchOutcome> {
  if (!BANGLA_LETTER.test(name) || !BANGLA_LETTER.test(father)) return { ok: false, error: "not_bangla" };
  const nk = nameKey(name), fk = nameKey(father);
  if ([...nk].length < SEARCH_LIMITS.minKey || [...fk].length < SEARCH_LIMITS.minKey) return { ok: false, error: "too_short" };

  let rows = await candidates(db, nk, fk);
  let usedKey = nk;
  if (rows.length === 0) {
    const first = firstWordKey(name);
    if (first !== nk && [...first].length >= SEARCH_LIMITS.minKey) {
      rows = await candidates(db, first, fk);
      usedKey = first;
    }
  }
  const score = (r: (typeof rows)[number]) =>
    (r.nameKey === usedKey ? 4 : 0) + (r.fatherKey === fk ? 2 : 0)
    - Math.abs(r.nameKey.length - usedKey.length) * 0.05 - Math.abs(r.fatherKey.length - fk.length) * 0.05;
  rows.sort((a, b) => score(b) - score(a));

  const results: VoterResult[] = rows.slice(0, SEARCH_LIMITS.results).map((r) => ({
    voterNo: String(r.voterNo), name: r.name, father: r.father, mother: r.mother, occupation: r.occupation,
    dob: r.dob, address: r.address, gender: r.gender, serial: r.serial,
    area: { code: r.areaCode, name: r.areaName, ward: r.ward },
  }));
  return { ok: true, results, more: rows.length > SEARCH_LIMITS.results };
}
