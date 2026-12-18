// Shared by the search API and the slip page (client-safe: no server imports).

export const SEARCH_LIMITS = {
  input: 60, // characters per field
  minKey: 2, // letters in the search key (after spelling folding), per field
  scan: 40, // candidate rows read per query (D1 budget)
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

/** Optional details that matched nobody and were ignored (results come from name + father's name only). */
export type Relaxed = "mother" | "ward" | "year" | "bari";

export type SearchResponse = { results: VoterResult[]; more: boolean; relaxed: Relaxed[] };
