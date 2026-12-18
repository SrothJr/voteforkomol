// Shared by the search API and the slip page (client-safe: no server imports).

export const SEARCH_LIMITS = {
  input: 60, // characters per field
  minKey: 2, // letters in the search key (after spelling folding), per field
  scan: 40, // candidate rows read per query (D1 budget)
  fuzzyScan: 300, // rows read by the close-spelling retry (only when nothing else matched)
  results: 5, // shown to the visitor
} as const;

/** One voter as returned by POST /api/voters/search (text exactly as printed in the EC list). */
export type VoterResult = {
  voterNo: string; // 12 digits
  name: string;
  father: string;
  mother: string;
  occupation: string;
  dob: string; // YYYY-MM-DD
  address: string;
  gender: "male" | "female";
  serial: number; // ক্রমিক নং in the area's male/female list
  area: { code: string; name: string; ward: number };
};

/** Optional details that ruled out everybody who matched by name + father's name. */
export type Relaxed = "mother" | "ward" | "year" | "bari" | "gender";

/** excluded: nobody matched all details, but `count` people match name + father's name (not shown); `by` = details none of them has. */
export type SearchResponse = { results: VoterResult[]; more: boolean; excluded: { count: number; by: Relaxed[] } };
