import { CircleHelp, ScrollText } from "lucide-react";
import Link from "@/components/link";
import { PageHero } from "@/components/page-hero";
import { faq } from "@/content/faq";
import { FaqJsonLd } from "@/features/seo/json-ld";
import { isLocale, localePath, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata({ params }: PageProps<"/[lang]/faq">) {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "bn") as Locale;
  const t = await getDictionary(l);
  return pageMeta(l, t, "faq", "/faq", t.faq.title);
}

export default async function FaqPage({ params }: PageProps<"/[lang]/faq">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = await getDictionary(lang);
  return (
    <div className="space-y-3 pb-2">
      <FaqJsonLd items={faq[lang]} lang={lang} />
      <PageHero title={t.faq.title} subtitle={t.faq.subtitle} Icon={CircleHelp} />
      <section className="mx-3 divide-y divide-line rounded-2xl bg-card px-4 shadow-sm">
        {faq[lang].map((f) => (
          <div key={f.q} className="py-4">
            <h2 className="text-[18px] font-bold">{f.q}</h2>
            <p className="mt-1 text-[16px] leading-relaxed text-ink/90">{f.a}</p>
          </div>
        ))}
      </section>
      <Link href={localePath(lang, "/manifesto")}
        className="mx-3 flex h-12 items-center justify-center gap-2 rounded-xl bg-brand text-[17px] font-bold text-white shadow-sm active:bg-brand-dark">
        <ScrollText className="size-5" aria-hidden /> {t.pages.readManifesto}
      </Link>
    </div>
  );
}
