import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-meta";
import { MessageSquareHeart } from "lucide-react";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { redirect } from "next/navigation";
import { localePath } from "@/i18n/config";
import { site } from "@/lib/site";
import { SymbolDisc } from "@/features/symbol/symbol-ui";
import { KenoKomolApp } from "@/features/supporters/keno-komol-app";

export async function generateMetadata({ params }: PageProps<"/[lang]/keno-komol">): Promise<Metadata> {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "bn") as Locale;
  const t = await getDictionary(l);
  return pageMeta(l, t, "keno", "/keno-komol", t.keno.title);
}

export default async function KenoKomolPage({ params }: PageProps<"/[lang]/keno-komol">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  // Paused (site.kenoKomolEnabled): old links land on the home page instead.
  if (!site.kenoKomolEnabled) redirect(localePath(lang, "/"));
  const t = await getDictionary(lang);
  const p = t.poster;
  return (
    <div className="space-y-3 pt-3">
      <section className="mx-3 rounded-2xl bg-gradient-to-br from-brand to-brand-dark p-5 text-white shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/15"><MessageSquareHeart className="size-7" aria-hidden /></span>
          <h1 className="font-display text-[30px] leading-tight font-extrabold">{t.keno.title}</h1>
          <SymbolDisc className="ml-auto size-17 shrink-0 shadow-lg ring-3 ring-gold" />
        </div>
        <p className="mt-2 text-[16px] leading-snug text-white/90">{t.keno.subtitle}</p>
      </section>
      <KenoKomolApp hearts={t.hearts} t={t.keno} lang={lang} card={t.photocard} candidate={{ name: t.candidate.name, role: t.candidate.role }}
        crop={{ cropTitle: p.cropTitle, cropHint: p.cropHint, cancel: p.cancel, smaller: p.smaller, bigger: p.bigger, rotate: p.rotate, cropDone: p.cropDone }} />
    </div>
  );
}
