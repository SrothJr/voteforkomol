// Spelling-tolerant search keys for Bangla names (voter list search: name + father's name).
// Used by the importer (scripts/import-voters/load.mts) AND the search API, so both sides fold
// spellings the same way. No dependencies: runs in Node scripts and in the Worker.
//
// The key is a consonant skeleton: titles (মোঃ, মোছাঃ, মৃত …) dropped, vowel signs dropped, letters that
// people swap folded together (স/শ/ষ/ছ, ন/ণ, জ/য/ঝ, ড়/ঢ়/র, ভ/ব and other aspirated/plain pairs …), conjuncts flattened, doubles collapsed,
// spaces removed. "মোঃ আহম্মদ উল্যাহ্" and "আহমদ উল্লা" both become "অহমদল".
// Changing this file changes stored keys: re-run the importer afterwards.

/** Leading words that are titles, not part of the name (compared after removing "ঃ", "." and ":"). */
const TITLES = new Set([
  "মো", "মোহা", "মুহা", "মোছা", "মোসা", "মোস্তা", "মোসাম্মৎ", "মোছাম্মৎ", "মোসাম্মাৎ", "মোছাম্মাৎ", "মোসাম্মত",
  "মোছাম্মত", "মৃত", "মরহুম", "মরহুমা", "মিসেস", "মিস", "শ্রী", "শ্রীমতি", "শ্রীমতী", "ডা", "আলহাজ", "আলহাজ্ব",
]);
/** "মোহাম্মদ"/"মুহাম্মাদ"… as a first word is used like a title (মোঃ), so it is dropped when more words follow. */
const MOHAMMAD = "মহমদ";

const FOLD: Record<string, string> = {
  "শ": "স", "ষ": "স", "ছ": "স",
  "ণ": "ন",
  "য": "জ", "ঝ": "জ",
  "ঢ": "ড",
  "ৎ": "ত",
  // aspirated = plain: typists mix them up (তানভীর/তানবীর, খুরশিদ/কুরশিদ)
  "খ": "ক", "ঘ": "গ", "ঠ": "ট", "থ": "ত", "ধ": "দ", "ভ": "ব",
  "ঙ": "ং",
  "ঋ": "র",
};
const VOWEL_SIGN = /[\u09BE-\u09CC\u09D7\u09E2\u09E3]/; // া ি ী ু ূ ৃ ৄ ে ৈ ো ৌ ৗ ৢ ৣ
const INDEPENDENT_VOWELS = /[অআইঈউঊএঐওঔ]/;

/** Skeleton of one word (no spaces); `first` = first word of the name. Doubles are collapsed later. */
function skeletonWord(w: string, first: boolean): string {
  let s = w
    .replace(/\u09DC/g, "র").replace(/\u09DD/g, "র") // precomposed ড় ঢ়
    .replace(/ড\u09BC|ঢ\u09BC/g, "র")
    .replace(/\u09DF|য\u09BC/g, "") // য় is a glide: আয়েশা = আএশা
    .replace(/\u09BC/g, "") // other nukta
    .replace(/্[যব]/g, "") // ya-phala / ba-phala: উল্যা = উলা, বিশ্বাস = বিশাস
    .replace(/[্ঁঃ]/g, "");
  // final হ after a vowel sign: উল্লাহ = উল্লা, আল্লাহ = আল্লা
  s = s.replace(/([\u09BE-\u09CC])হ$/, "$1");
  let out = "";
  for (const [i, ch] of [...s].entries()) {
    if (INDEPENDENT_VOWELS.test(ch)) {
      // only "the name starts with a vowel" is kept, not which one (এনামুল/ইনামুল); inside a name
      // vowels go, so word splits do not matter (শামছু উদ্দিন = শামসুদ্দীন)
      if (first && i === 0) out += "অ";
      continue;
    }
    if (VOWEL_SIGN.test(ch)) continue;
    const c = FOLD[ch] ?? ch;
    if (!/[\u0980-\u09FF]/.test(c) || /[০-৯]/.test(c)) continue; // not a Bangla letter
    out += c;
  }
  return out;
}

/** Words of a name with leading titles removed (a lone title is kept). */
function nameWords(input: string): string[] {
  const words = input
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .split(/[\s,.:;()\-_/'"]+|ঃ(?=\S)/)
    .map((w) => w.replace(/ঃ/g, "").trim())
    .filter(Boolean);
  while (words.length > 1 && (TITLES.has(words[0]) || collapse(skeletonWord(words[0], false)) === MOHAMMAD)) words.shift();
  return words;
}

// collapse doubles, also across words: আহম্মদ = আহমদ, আবদুল লতিফ = আবদুলতিফ
const collapse = (s: string) => s.replace(/(.)\1+/gu, "$1");

/** Search key for a name as written in the list or typed by a visitor. A lone title keeps its own key
 * (one father is printed only as "মৃত"); callers enforce a minimum key length. "" if no Bangla letters. */
export function nameKey(input: string): string {
  return collapse(nameWords(input).map((w, i) => skeletonWord(w, i === 0)).join(""));
}

/** Key of the first real word only ("রত্না বেগম" → key of "রত্না"): fallback when the full name finds nobody. */
export function firstWordKey(input: string): string {
  const [w] = nameWords(input);
  return w ? collapse(skeletonWord(w, true)) : "";
}
