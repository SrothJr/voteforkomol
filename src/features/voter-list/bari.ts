// Bari (homestead) names from voter addresses, grouped by sound. Used by scripts/import-voters/baris.mts
// (builds the voter_baris table) and the voter list API (checks a voter really belongs to a bari).
// No dependencies besides search-key: runs in Node scripts and in the Worker.
import { nameKey } from "../voter-slip/search-key.ts";

/** Words that mark a homestead/house name: বাড়ি, বাড়ী, বাড়ির, বড়ী, মঞ্জিল, ভবন … */
function isBariWord(w: string): boolean {
  const s = w.normalize("NFC");
  return /^বা.?[ড়র].?[িী]র?$/.test(s) || /^ব[ড়র][িী]র?$/.test(s) || /^(মঞ্জিল|মন্জিল|মনজিল|ভবন)$/.test(s);
}

/** The address part naming the bari ("রজব আলীর বাড়ী" in "রজব আলীর বাড়ী, মানপুর, বেগমগঞ্জ"), or null. */
export function bariPart(address: string): string | null {
  for (const part of address.split(",")) {
    const p = part.trim().replace(/\s+/g, " ");
    if (p.split(" ").some(isBariWord)) return p;
  }
  return null;
}

/**
 * Spelling-tolerant key of a bari part: the name without the বাড়ি word, folded like voter names, with a
 * final possessive র dropped (ঘোষের বাড়ি = ঘোষ বাড়ি, সুবেদারের = সুবেদার). "" when nothing is left.
 */
export function bariKeyOf(part: string): string {
  const key = nameKey(part.split(/\s+/).filter((w) => !isBariWord(w)).join(" "));
  return key.length > 1 ? key.replace(/র$/, "") : key;
}
