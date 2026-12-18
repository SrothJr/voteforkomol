// Spelling-tolerant search keys for names (voter list search: name + father's name, also mother / bari).
// Used by the importer (scripts/import-voters/load.mts) AND the search API, so both sides fold
// spellings the same way. No dependencies: runs in Node scripts and in the Worker.
//
// The key is a consonant skeleton in Bangla letters: titles (মোঃ, মোছাঃ, মৃত, Md, Mst …) dropped, vowels dropped,
// letters that sound alike folded together, doubles collapsed, spaces removed. Visitors may type in Bangla OR in
// English letters ("Md. Abul Kalam"): English words are turned into the same skeleton, so both find the Bangla list.
//   "মোঃ আহম্মদ উল্যাহ্", "আহমদ উল্লা", "Ahmed Ullah" → "অহমদল"
// Folding is as loose as English spelling needs: ত/ট/থ/ঠ, দ/ড/ধ/ঢ, ক/খ, গ/ঘ, ব/ভ, স/শ/ষ/ছ, ন/ণ/ং/ঙ/ঞ, জ/য/ঝ, র/ড়/ঢ়.
// Changing this file changes stored keys: re-run the importer afterwards.

/** Leading words that are titles, not part of the name (compared after removing "ঃ", "." and ":"). */
const TITLES = new Set([
  "মো", "মোহা", "মুহা", "মোছা", "মোসা", "মোস্তা", "মোসাম্মৎ", "মোছাম্মৎ", "মোসাম্মাৎ", "মোছাম্মাৎ", "মোসাম্মত",
  "মোছাম্মত", "মৃত", "মরহুম", "মরহুমা", "মিসেস", "মিস", "শ্রী", "শ্রীমতি", "শ্রীমতী", "ডা", "আলহাজ", "আলহাজ্ব",
]);
const LATIN_TITLES = new Set([
  "md", "mo", "mohd", "mst", "most", "mosammat", "mossammat", "mosammad", "musammat", "mosamat", "mrs", "mr", "miss", "ms",
  "late", "mrit", "mrito", "marhum", "dr", "sri", "shri", "sree", "srimoti", "srimati", "alhaj", "alhaz", "alhajj",
]);
/** Mohammad as a first word is used like a title (মোঃ = Md). Compared before doubles collapse: মোহাম্মদ ≠ মাহমুদ. */
const MOHAMMAD = "মহমমদ";
const LATIN_MOHAMMAD = /^m[ou]h?[aoe]mm?[aeo]d$/; // Mohammad, Muhammed, Mohammod (not Mahmud)
const LATIN_MOSAMMAT = /^m[ou]s+[ao]m+[ao]?[td]$/; // Mosammat, Mossammt, Musammad

const FOLD: Record<string, string> = {
  "শ": "স", "ষ": "স", "ছ": "স",
  "ণ": "ন", "ঙ": "ন", "ং": "ন", "ঞ": "ন",
  "য": "জ", "ঝ": "জ",
  "ৎ": "ত",
  // aspirated = plain, and English can't tell ত/ট or দ/ড apart (তানভীর/তানবীর, Tanvir)
  "খ": "ক", "ঘ": "গ", "থ": "ত", "ট": "ত", "ঠ": "ত", "ধ": "দ", "ড": "দ", "ঢ": "দ", "ভ": "ব",
  "ঋ": "র",
};
const VOWEL_SIGN = /[\u09BE-\u09CC\u09D7\u09E2\u09E3]/; // া ি ী ু ূ ৃ ৄ ে ৈ ো ৌ ৗ ৢ ৣ
const INDEPENDENT_VOWELS = /[অআইঈউঊএঐওঔ]/;

/** Skeleton of one Bangla word, doubles not yet collapsed; `first` = first word of the name. */
function banglaWord(w: string, first: boolean): string {
  let s = w
    .replace(/\u09DC/g, "র").replace(/\u09DD/g, "র") // precomposed ড় ঢ়
    .replace(/ড\u09BC|ঢ\u09BC/g, "র")
    .replace(/\u09DF|য\u09BC/g, "") // য় is a glide: আয়েশা = আএশা
    .replace(/\u09BC/g, "") // other nukta
    .replace(/্[যব]/g, "") // ya-phala / ba-phala: উল্যা = উলা, বিশ্বাস = বিশাস
    .replace(/ৃ/g, "র") // কৃষ্ণ = Krishna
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
    if (!/[\u0985-\u09B9]/.test(c)) continue; // not a Bangla letter
    out += c;
  }
  return out;
}

// English letters → the same skeleton. Digraphs first; "h" after a consonant only marks aspiration.
const LATIN_DIGRAPHS: Record<string, string> = {
  kh: "ক", gh: "গ", ch: "চ", jh: "জ", th: "ত", dh: "দ", ph: "ফ", bh: "ব", sh: "স", rh: "র",
};
const LATIN: Record<string, string> = {
  k: "ক", c: "ক", q: "ক", g: "গ", j: "জ", z: "জ", t: "ত", d: "দ", n: "ন", p: "প", f: "ফ",
  b: "ব", v: "ব", m: "ম", r: "র", l: "ল", s: "স", h: "হ", x: "কস",
};
const LATIN_VOWEL = /[aeiouyw]/; // y and w are vowels/glides here: Yasin = ইয়াছিন, Rowshan = রওশন

/** Skeleton of one English-letter word, doubles not yet collapsed. */
function latinWord(word: string, first: boolean): string {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  let out = "";
  for (let i = 0; i < w.length; i++) {
    const ch = w[i];
    if (LATIN_VOWEL.test(ch)) {
      if (first && i === 0) out += "অ";
      continue;
    }
    // "ng" before a consonant or at the end is ং/ঙ alone (Pingki = পিংকি); before a vowel the g is sounded (Sangita = সঙ্গীতা)
    if (ch === "n" && w[i + 1] === "g" && (i + 2 >= w.length || !LATIN_VOWEL.test(w[i + 2]))) { out += "ন"; i++; continue; }
    const di = LATIN_DIGRAPHS[w.slice(i, i + 2)];
    if (di) { out += di; i++; continue; }
    if (ch === "h") {
      const afterVowel = i === 0 || LATIN_VOWEL.test(w[i - 1]);
      if (!afterVowel || i === w.length - 1) continue; // aspiration mark (chh) / final h (Ullah, Shah)
    }
    out += LATIN[ch] ?? "";
  }
  return out;
}

const isLatin = (w: string) => /[a-z]/i.test(w) && !/[\u0980-\u09FF]/.test(w);
const wordKey = (w: string, first: boolean) => (isLatin(w) ? latinWord(w, first) : banglaWord(w, first));

function isTitle(w: string): boolean {
  if (isLatin(w)) { const l = w.toLowerCase(); return LATIN_TITLES.has(l) || LATIN_MOHAMMAD.test(l) || LATIN_MOSAMMAT.test(l); }
  return TITLES.has(w) || banglaWord(w, false) === MOHAMMAD;
}

/** Words of a name with leading titles removed (a lone title is kept). */
function nameWords(input: string): string[] {
  const words = input
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .split(/[\s,.:;()\-_/'"]+|ঃ(?=\S)/)
    .map((w) => w.replace(/ঃ/g, "").trim())
    .filter(Boolean);
  while (words.length > 1 && isTitle(words[0])) words.shift();
  return words;
}

// collapse doubles, also across words: আহম্মদ = আহমদ, আবদুল লতিফ = আবদুলতিফ
const collapse = (s: string) => s.replace(/(.)\1+/gu, "$1");

/** Search key for a name as written in the list or typed by a visitor (Bangla or English letters, or mixed).
 * A lone title keeps its own key (one father is printed only as "মৃত"); callers enforce a minimum key length. */
export function nameKey(input: string): string {
  return collapse(nameWords(input).map((w, i) => wordKey(w, i === 0)).join(""));
}

/** Key of the first real word only ("রত্না বেগম" → key of "রত্না"): fallback when the full name finds nobody. */
export function firstWordKey(input: string): string {
  const [w] = nameWords(input);
  return w ? collapse(wordKey(w, true)) : "";
}
