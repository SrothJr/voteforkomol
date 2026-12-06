import "server-only";
import type { Locale } from "./config";
import type { Dictionary } from "./dictionaries/bn";

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  bn: () => import("./dictionaries/bn").then((m) => m.default),
  en: () => import("./dictionaries/en").then((m) => m.default),
};

export const getDictionary = (locale: Locale) => dictionaries[locale]();
export type { Dictionary };
