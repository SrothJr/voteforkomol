// Bari (homestead) names from voter addresses, grouped by sound. Used by scripts/import-voters/baris.mts
// (builds the voter_baris table) and the voter list API (checks a voter really belongs to a bari).
// No dependencies besides search-key: runs in Node scripts and in the Worker.
import { nameKey } from "../voter-slip/search-key.ts";

/** Most spellings one bari may have (each is a bound value in the API's query; D1 allows 100 per query). */
export const BARI_SPELLINGS = 90;

/** Words that mark a homestead/house name: বাড়ি, বাড়ী, বাড়ির, বড়ী, মঞ্জিল, ভবন … */
function isBariWord(w: string): boolean {
  const s = w.normalize("NFC");
  return /^বা.?[ড়র].?[িী]র?$/.test(s) || /^ব[ড়র][িী]র?$/.test(s) || /^(মঞ্জিল|মন্জিল|মনজিল|ভবন)$/.test(s);
}

/** Misprints of the word, only tried when no part has a proper one: বাড়িু, বাড়, বড়াি, or glued on (নোয়াবাড়ী). */
const LOOSE_WORD = /^(.*)(?:বাড\u09BC[িী](?:র|ু|ঙ|অ)?|বা[ডর][িী])$/;
const LOOSE_ALONE = /^(?:বাড\u09BC|বড\u09BCা[িী])$/;

/** The words of a part without the বাড়ি word, or null when it names no homestead. */
function bariWords(part: string, loose: boolean): string[] | null {
  const words = part.normalize("NFC").split(loose ? /[\s()\-]+/ : /\s+/).filter(Boolean);
  let found = false;
  const rest = words.flatMap((w) => {
    if (isBariWord(w) || (loose && LOOSE_ALONE.test(w))) { found = true; return []; }
    const glued = loose ? w.match(LOOSE_WORD) : null;
    if (glued) { found = true; return glued[1] ? [glued[1]] : []; }
    return [w];
  });
  if (!found) return null;
  // "বারি বাড়ি": the name itself looks like the word
  return rest.length === 0 && words.length > 1 ? words.slice(0, -1) : rest;
}

/** The address part naming the bari ("রজব আলীর বাড়ী" in "রজব আলীর বাড়ী, মানপুর, বেগমগঞ্জ"), or null. */
export function bariPart(address: string): string | null {
  const parts = address.split(",").map((p) => p.trim().replace(/\s+/g, " "));
  return parts.find((p) => bariWords(p, false)) ?? parts.slice(0, -1).find((p) => bariWords(p, true)) ?? null;
}

/**
 * Spelling-tolerant key of a bari part: the name without the বাড়ি word, folded like voter names, with a
 * final possessive র dropped (ঘোষের বাড়ি = ঘোষ বাড়ি, সুবেদারের = সুবেদার). "" when nothing is left.
 */
export function bariKeyOf(part: string): string {
  const key = nameKey((bariWords(part, false) ?? bariWords(part, true) ?? []).join(" "));
  return key.length > 1 ? key.replace(/র$/, "") : key;
}
