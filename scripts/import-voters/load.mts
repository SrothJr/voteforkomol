// Load the extracted voter list (extract.py → voters.csv + areas.csv) into D1.
// Replaces both tables completely (the EC list is the source of truth; re-run after a new list or a nameKey change).
//
//   node scripts/import-voters/load.mts <folder with voters.csv> --local
//   node scripts/import-voters/load.mts <folder with voters.csv> --remote   (production — only when the user asks)
//
// The generated SQL holds personal data: it is written next to the CSVs (git-ignored data/ folder) as voters.sql.
// Production cost: ~40k rows + 2 indexes (search, area list) ≈ 120k rows written — MORE than the D1 free plan's
// 100k/day. A production reload needs a plan first (e.g. drop voters_area_idx, load, re-create it the next day).
// It also empties voter_baris: run baris.mts afterwards.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { nameKey } from "../../src/features/voter-slip/search-key.ts";
import { readCsv } from "./csv.mts";

const args = process.argv.slice(2);
const target = args.includes("--remote") ? "--remote" : args.includes("--local") ? "--local" : null;
const dir = args.find((a) => !a.startsWith("--"));
if (!target || !dir) {
  console.error("usage: node scripts/import-voters/load.mts <folder with voters.csv> --local|--remote");
  process.exit(1);
}

const q = (s: string | number | null) => (s === null ? "NULL" : typeof s === "number" ? String(s) : `'${s.replace(/'/g, "''")}'`);

const areaRows = readCsv(path.join(dir, "areas.csv"));
const voterRows = readCsv(path.join(dir, "voters.csv"));

// areas.csv has one row per area and gender
const areas = new Map<string, { name: string; ward: number; male: number; female: number; po: string; pc: string }>();
for (const a of areaRows) {
  const cur = areas.get(a.code) ?? { name: a.area_name, ward: Number(a.ward), male: 0, female: 0, po: a.post_office, pc: a.post_code };
  if (cur.name !== a.area_name || cur.ward !== Number(a.ward)) throw new Error(`area ${a.code}: male/female headers differ`);
  cur[a.gender === "male" ? "male" : "female"] = Number(a.expected);
  areas.set(a.code, cur);
}

const problems: string[] = [];
const seen = new Set<string>();
const values: string[] = [];
for (const v of voterRows) {
  if (!/^\d{12}$/.test(v.voter_no)) problems.push(`bad voter no ${v.voter_no}`);
  if (seen.has(v.voter_no)) problems.push(`duplicate ${v.voter_no}`);
  seen.add(v.voter_no);
  if (!areas.has(v.area_code)) problems.push(`${v.voter_no}: unknown area ${v.area_code}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.dob)) problems.push(`${v.voter_no}: bad dob`);
  const nk = nameKey(v.name), fk = nameKey(v.father);
  if (!nk || !fk) problems.push(`${v.voter_no}: empty search key (name ${JSON.stringify(v.name)}, father ${JSON.stringify(v.father)})`);
  values.push(`(${[Number(v.voter_no), v.area_code, v.gender, Number(v.serial), v.name, v.father, v.mother, v.occupation, v.dob, v.address, nk, fk].map(q).join(",")})`);
}
const expected = [...areas.values()].reduce((n, a) => n + a.male + a.female, 0);
if (values.length !== expected) problems.push(`${values.length} voters, area headers say ${expected}`);
if (problems.length) {
  console.error(problems.slice(0, 30).join("\n") + (problems.length > 30 ? `\n… ${problems.length} problems` : ""));
  process.exit(1);
}

const sql: string[] = ["DELETE FROM voter_baris;", "DELETE FROM voters;", "DELETE FROM voter_areas;"];
sql.push("INSERT INTO voter_areas (code, name, ward, male_count, female_count, post_office, post_code) VALUES\n" +
  [...areas].map(([code, a]) => `(${[code, a.name, a.ward, a.male, a.female, a.po || null, a.pc || null].map(q).join(",")})`).join(",\n") + ";");
const cols = "voter_no, area_code, gender, serial, name, father, mother, occupation, dob, address, name_key, father_key";
for (let i = 0; i < values.length; i += 50) { // keep each statement well under D1's 100 KB limit
  sql.push(`INSERT INTO voters (${cols}) VALUES\n${values.slice(i, i + 50).join(",\n")};`);
}
const file = path.join(dir, "voters.sql");
fs.writeFileSync(file, sql.join("\n") + "\n", { mode: 0o600 });
console.log(`${areas.size} areas, ${values.length} voters → ${file} (${(fs.statSync(file).size / 1e6).toFixed(1)} MB)`);

execFileSync("npx", ["wrangler", "d1", "execute", "voteforkomol", target, "--file", file, "--yes"], { stdio: "inherit" });
