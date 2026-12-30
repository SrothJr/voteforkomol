// Build the voter_baris table (bari names per voter area, for the /voter-list dashboard) from voters.csv.
// Run after load.mts (which empties the table):
//
//   node scripts/import-voters/baris.mts <folder with voters.csv> --local
//   node scripts/import-voters/baris.mts <folder with voters.csv> --remote   (production — only when the user asks)
//
// Spellings that fold to the same key (bari.ts) become one row, labelled with the most common spelling; other
// misspellings are joined by the hand-reviewed list data/bari-review.txt. The voters themselves are never changed.
// `--dry` only writes the SQL file.
// Production cost: ~3,000 rows deleted + inserted, two writes each. The SQL holds no personal data (place names + counts) but stays next to the CSVs.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { BARI_SPELLINGS, bariKeyOf, bariPart } from "../../src/features/voter-list/bari.ts";
import { readCsv } from "./csv.mts";

const args = process.argv.slice(2);
const target = args.includes("--dry") ? "--dry" : args.includes("--remote") ? "--remote" : args.includes("--local") ? "--local" : null;
const dir = args.find((a) => !a.startsWith("--"));
if (!target || !dir) {
  console.error("usage: node scripts/import-voters/baris.mts <folder with voters.csv> --local|--remote|--dry");
  process.exit(1);
}

type Group = { key: string; spellings: Map<string, number>; male: number; female: number };
const areas = new Map<string, Map<string, Group>>(); // area → exact address part → its bari
const byKey = new Map<string, Group>(); // "area|key"
let without = 0;
const newGroup = (key: string): Group => ({ key, spellings: new Map(), male: 0, female: 0 });
type Voter = { area: string; part: string; male: boolean };
const named: Voter[] = [];
for (const v of readCsv(path.join(dir, "voters.csv"))) {
  const part = bariPart(v.address);
  const key = part ? bariKeyOf(part) : "";
  if (!part || !key) { without++; continue; }
  named.push({ area: v.area_code, part, male: v.gender === "male" });
  const id = `${v.area_code}|${key}`;
  if (!byKey.has(id)) byKey.set(id, newGroup(key));
  const parts = areas.get(v.area_code) ?? new Map<string, Group>();
  areas.set(v.area_code, parts);
  if (!parts.has(part)) parts.set(part, byKey.get(id)!);
}

// Hand-reviewed corrections (private file next to the voter data): different names that share a key are taken
// apart, then different spellings of one bari are joined. A line that matches nothing stops the import.
const reviewFile = path.join(dir, "..", "bari-review.txt");
const review = fs.existsSync(reviewFile) ? fs.readFileSync(reviewFile, "utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")) : [];
if (!review.length) console.warn(`! no ${reviewFile}: only automatic grouping`);
const bad = (line: string) => { console.error(`${reviewFile}: no such bari: ${line}`); process.exit(1); };
const fields = (line: string) => line.slice(1).split("|").map((s) => s.trim());
let splits = 0, joins = 0;
for (const line of review.filter((l) => l.startsWith("/"))) {
  const [area, prefixes] = fields(line);
  const parts = areas.get(area) ?? new Map<string, Group>();
  // the bari word follows the name, so "বড়" does not take "বড় মিয়া বাড়ি" (another key anyway)
  const names = prefixes.split(",").map((p) => bariKeyOf(`${p} বাড়ি`) + "|" + p);
  const hit = [...parts].filter(([part, g]) => names.some((n) => { const [k, p] = n.split("|"); return g.key === k && (part + " ").startsWith(p + " "); }));
  if (!hit.length) bad(line);
  splits++;
  const g = newGroup(`${hit[0][1].key}-${splits}`);
  for (const [part] of hit) parts.set(part, g);
}
for (const line of review.filter((l) => l.startsWith("="))) {
  const [area, a, b] = fields(line);
  const parts = areas.get(area) ?? new Map<string, Group>();
  const from = parts.get(a), to = parts.get(b);
  if (!from || !to) { bad(line); continue; }
  if (from === to) continue;
  for (const [part, g] of parts) if (g === from) parts.set(part, to);
  joins++;
}
const groups = new Map<string, Group>();
for (const v of named) {
  const g = areas.get(v.area)!.get(v.part)!;
  g.spellings.set(v.part, (g.spellings.get(v.part) ?? 0) + 1);
  g[v.male ? "male" : "female"]++;
  groups.set(`${v.area}|${g.key}`, g);
}
const most = Math.max(...[...groups.values()].map((g) => g.spellings.size));
if (most > BARI_SPELLINGS) { console.error(`a bari has ${most} spellings, the API reads ${BARI_SPELLINGS}`); process.exit(1); }
console.log(`review: ${splits} taken apart, ${joins} joined; most spellings in one bari: ${most}`);

const q = (s: string | number) => (typeof s === "number" ? String(s) : `'${s.replace(/'/g, "''")}'`);
const values = [...groups].map(([id, g]) => {
  const [area, key] = id.split("|");
  const spellings = [...g.spellings].sort((a, b) => b[1] - a[1]).map(([s]) => s);
  return `(${[area, key, spellings[0], JSON.stringify(spellings), g.male, g.female].map(q).join(",")})`;
});
const sql = ["DELETE FROM voter_baris;"];
for (let i = 0; i < values.length; i += 200) {
  sql.push(`INSERT INTO voter_baris (area_code, bari_key, label, spellings, male_count, female_count) VALUES\n${values.slice(i, i + 200).join(",\n")};`);
}
const file = path.join(dir, "baris.sql");
fs.writeFileSync(file, sql.join("\n") + "\n", { mode: 0o600 });
console.log(`${groups.size} baris (${without} voters without a bari name) → ${file}`);

if (target !== "--dry") execFileSync("npx", ["wrangler", "d1", "execute", "voteforkomol", target, "--file", file, "--yes"], { stdio: "inherit" });
