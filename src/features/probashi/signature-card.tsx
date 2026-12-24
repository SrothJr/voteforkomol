import type { ReactNode } from "react";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { imgUrl } from "@/features/komol-posts/types";
import { formatNumber } from "@/lib/site";
import { countryName } from "./countries";
import { Flag } from "./country-picker";
import type { Signature } from "./types";

/** One person in the list: photo, name, country, home in Rajganj, comment. */
export function SignatureCard({ s, wardN, lang, children }: {
  s: Signature; wardN: Dictionary["probashi"]["wardN"]; lang: "bn" | "en"; children?: ReactNode;
}) {
  return (
    <article className="rounded-2xl bg-card p-4 shadow-sm">
      <div className="flex items-center gap-3.5">
        {s.photoId
          // eslint-disable-next-line @next/next/no-img-element -- already resized on the sender's phone
          ? <img src={imgUrl(s.photoId)} alt="" width={76} height={76} loading="lazy" className="size-19 shrink-0 rounded-2xl bg-page object-cover" />
          : <span className="flex size-19 shrink-0 items-center justify-center rounded-2xl bg-brand-soft font-display text-[32px] font-bold text-brand" aria-hidden>{s.name.slice(0, 1)}</span>}
        <div className="min-w-0 flex-1">
          <h3 className="font-voter text-[18px] leading-snug font-bold break-words">{s.name}</h3>
          <p className="mt-0.5 flex items-center gap-2 text-[15px] leading-snug font-semibold text-brand"><Flag code={s.country} className="h-[15px] w-5" /> {countryName(s.country, lang)}</p>
          <p className="mt-0.5 text-[14px] leading-snug break-words text-muted">{wardN.replace("{n}", formatNumber(s.ward, lang))} · {s.bari}</p>
        </div>
      </div>
      <p className="mt-3 text-[16px] leading-relaxed break-words whitespace-pre-line">{s.message}</p>
      {children}
    </article>
  );
}
