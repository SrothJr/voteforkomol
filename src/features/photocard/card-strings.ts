import type { Dictionary } from "@/i18n/dictionaries/bn";
import { site } from "@/lib/site";
import type { CardStrings } from "./compose";

/** Fixed texts printed on every photocard. */
export function cardStrings(t: Dictionary["photocard"], candidate: { name: string; role: string }): CardStrings {
  return {
    candidateName: candidate.name, role: candidate.role, union: t.union, voteDate: t.voteDate,
    url: site.url.replace(/^https?:\/\//, ""),
    supporterLabel: t.supporterLabel, komolLabel: t.komolLabel, speechLabel: t.speechLabel, kenoTitle: t.kenoTitle, symbolCaption: t.symbolCaption,
  };
}
