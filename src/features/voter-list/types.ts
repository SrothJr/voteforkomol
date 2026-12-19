// Voter list dashboard (/voter-list): shapes shared by the API and the page (client-safe).
import type { VoterResult } from "@/features/voter-slip/types";

export type Gender = "male" | "female";

export const LIST_LIMITS = {
  page: 20, // cards per request in an area list
  bari: 600, // most voters returned for one bari (largest bari: ~313)
  search: 30, // name search results
} as const;

export type ListArea = { code: string; name: string; ward: number; male: number; female: number };
export type ListBari = { key: string; label: string; male: number; female: number };
/** One voter card; the area comes from the areas list the page already has. */
export type ListVoter = Omit<VoterResult, "area"> & { areaCode: string };

export type AreasResponse = { areas: ListArea[] };
export type PageResponse = { voters: ListVoter[]; more: boolean };
export type BarisResponse = { baris: ListBari[] };
export type BariResponse = { label: string; male: number; female: number; voters: ListVoter[] };
