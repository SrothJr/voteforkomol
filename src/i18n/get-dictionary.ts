import "server-only";
import { fillSymbol } from "@/features/symbol/symbols";
import type { Locale } from "./config";
import type { Dictionary } from "./dictionaries/bn";

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  bn: () => import("./dictionaries/bn").then((m) => m.default),
  en: () => import("./dictionaries/en").then((m) => m.default),
};

/** Fills the {symbol…} marks (election symbol, see features/symbol) in every text. */
function fill<T>(v: T): T {
  if (typeof v === "string") return fillSymbol(v) as T;
  if (Array.isArray(v)) return v.map(fill) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x)])) as T;
  return v;
}

export const getDictionary = (locale: Locale) => dictionaries[locale]().then(fill);
export type { Dictionary };
