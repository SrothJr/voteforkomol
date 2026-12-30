import "server-only";
import { and, asc, desc, eq, gt, gte, lt, or, sql, type SQL } from "drizzle-orm";
import type { Db } from "@/db/client";
import { voterAreas, voterBaris, voters } from "@/db/schema";
import { nameKey } from "@/features/voter-slip/search-key";
import { BARI_SPELLINGS, bariPart } from "./bari";
import { LIST_LIMITS, type Gender, type ListArea, type ListBari, type ListVoter } from "./types";

// D1 rows read per call ≈ rows returned: every query walks an index range (voters_area_idx, voters_search_idx,
// voter_baris primary key). The only exception is a bari's voters: that reads the area's list once (≤ 4,562 rows).

const voterCols = {
  voterNo: voters.voterNo, areaCode: voters.areaCode, gender: voters.gender, serial: voters.serial, name: voters.name,
  father: voters.father, mother: voters.mother, occupation: voters.occupation, dob: voters.dob, address: voters.address,
};
type VoterRow = { [K in keyof typeof voterCols]: (typeof voterCols)[K]["_"]["data"] };
const toVoter = (r: VoterRow): ListVoter => ({ ...r, voterNo: String(r.voterNo) });

/** All 27 voter areas with their counts (union, ward and area totals are sums of these). */
export async function listAreas(db: Db): Promise<ListArea[]> {
  return db.select({ code: voterAreas.code, name: voterAreas.name, ward: voterAreas.ward, male: voterAreas.maleCount, female: voterAreas.femaleCount })
    .from(voterAreas).orderBy(asc(voterAreas.ward), asc(voterAreas.code));
}

/** One page of an area's male or female list, in EC order (serial), after the given serial. */
export async function areaPage(db: Db, area: string, gender: Gender, after: number) {
  const rows = await db.select(voterCols).from(voters)
    .where(and(eq(voters.areaCode, area), eq(voters.gender, gender), gt(voters.serial, after)))
    .orderBy(asc(voters.serial)).limit(LIST_LIMITS.page + 1);
  return { voters: rows.slice(0, LIST_LIMITS.page).map(toVoter), more: rows.length > LIST_LIMITS.page };
}

/** The area's bari names, biggest first. */
export async function areaBaris(db: Db, area: string): Promise<ListBari[]> {
  return db.select({ key: voterBaris.bariKey, label: voterBaris.label, male: voterBaris.maleCount, female: voterBaris.femaleCount })
    .from(voterBaris).where(eq(voterBaris.areaCode, area))
    .orderBy(desc(sql`${voterBaris.maleCount} + ${voterBaris.femaleCount}`), asc(voterBaris.label));
}

/** Everybody of one bari (male list first), or null when the bari is unknown. */
export async function bariVoters(db: Db, area: string, key: string, gender?: Gender) {
  const [bari] = await db.select({ label: voterBaris.label, spellings: voterBaris.spellings, male: voterBaris.maleCount, female: voterBaris.femaleCount })
    .from(voterBaris).where(and(eq(voterBaris.areaCode, area), eq(voterBaris.bariKey, key))).limit(1);
  if (!bari) return null;
  const spellings = (JSON.parse(bari.spellings) as string[]).slice(0, BARI_SPELLINGS);
  const where: SQL[] = [eq(voters.areaCode, area)];
  if (gender) where.push(eq(voters.gender, gender));
  where.push(or(...spellings.map((s) => sql`instr(${voters.address}, ${s}) > 0`))!);
  const rows = await db.select(voterCols).from(voters).where(and(...where))
    .orderBy(desc(voters.gender), asc(voters.serial)).limit(LIST_LIMITS.bari);
  // instr also finds "খামার বাড়ী" inside "বড় খামার বাড়ী": keep only voters whose own bari part is one of
  // this bari's spellings (joined spellings come from the reviewed list, see scripts/import-voters/baris.mts)
  const own = new Set(spellings);
  const list = rows.filter((r) => { const p = bariPart(r.address); return !!p && own.has(p); }).map(toVoter);
  return { label: bari.label, male: bari.male, female: bari.female, voters: list };
}

/** Voters whose name starts with the typed name (spelling-tolerant key), optionally inside one ward or area. */
export async function searchNames(db: Db, q: string, opts: { ward?: number; area?: string; gender?: Gender }) {
  const key = nameKey(q);
  if ([...key].length < 2) return null;
  const where: SQL[] = [gte(voters.nameKey, key), lt(voters.nameKey, key + "\uffff")];
  if (opts.gender) where.push(eq(voters.gender, opts.gender));
  // "+area_code" keeps SQLite on the name index (a name range is far smaller than a whole area or ward)
  if (opts.area) where.push(sql`+${voters.areaCode} = ${opts.area}`);
  else if (opts.ward) {
    const codes = (await listAreas(db)).filter((a) => a.ward === opts.ward).map((a) => a.code);
    where.push(sql`+${voters.areaCode} IN (${sql.join(codes.map((c) => sql`${c}`), sql`, `)})`);
  }
  const rows = await db.select(voterCols).from(voters).where(and(...where)).limit(LIST_LIMITS.search + 1);
  rows.sort((a, b) => a.name.localeCompare(b.name, "bn"));
  return { voters: rows.slice(0, LIST_LIMITS.search).map(toVoter), more: rows.length > LIST_LIMITS.search };
}
