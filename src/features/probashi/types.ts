// Shape of a signature from a Rajganj person abroad, as the browser sees it.
export type Signature = {
  id: number;
  name: string;
  country: string; // ISO code, see countries.ts
  ward: number;
  bari: string;
  message: string;
  createdAt: number; // unix seconds
  photoId: string | null;
};
export type SignaturePage = { items: Signature[]; next: number | null };
export type PublicSignaturePage = SignaturePage & { total: number; countries: number };
export type SignatureStatus = "pending" | "approved";

export const PROBASHI_LIMITS = { name: 60, bari: 60, message: 400, minWords: 20, maxWords: 30 } as const;

/** Words as people count them: a lone "।", "-" or emoji is not a word. */
export const countWords = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
