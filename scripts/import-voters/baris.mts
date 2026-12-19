// Build the voter_baris table (bari names per voter area, for the /voter-list dashboard) from voters.csv.
// Run after load.mts (which empties the table):
//
//   node scripts/import-voters/baris.mts <folder with voters.csv> --local
//   node scripts/import-voters/baris.mts <folder with voters.csv> --remote   (production — only when the user asks)
//
// Spellings that fold to the same key (bari.ts) become one row, labelled with the most common spelling.
// Production cost: ~4,300 rows written. The SQL holds no personal data (place names + counts) but stays next to the CSVs.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { bariKeyOf, bariPart } from "../../src/features/voter-list/bari.ts";
import { readCsv } from "./csv.mts";

const args = process.argv.slice(2);
const target = args.includes("--remote") ? "--remote" : args.includes("--local") ? "--local" : null;
const dir = args.find((a) => !a.startsWith("--"));
if (!target || !dir) {
  console.error("usage: node scripts/import-voters/baris.mts <folder with voters.csv> --local|--remote");
  process.exit(1);
}

type Group = { spellings: Map<string, number>; male: number; female: number };
const groups = new Map<string, Group>(); // "area|key"
let without = 0;
for (const v of readCsv(path.join(dir, "voters.csv"))) {
  const part = bariPart(v.address);
  const key = part ? bariKeyOf(part) : "";
  if (!part || !key) { without++; continue; }
  const id = `${v.area_code}|${key}`;
  const g = groups.get(id) ?? { spellings: new Map(), male: 0, female: 0 };
  g.spellings.set(part, (g.spellings.get(part) ?? 0) + 1);
  g[v.gender === "male" ? "male" : "female"]++;
  groups.set(id, g);
}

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

execFileSync("npx", ["wrangler", "d1", "execute", "voteforkomol", target, "--file", file, "--yes"], { stdio: "inherit" });
