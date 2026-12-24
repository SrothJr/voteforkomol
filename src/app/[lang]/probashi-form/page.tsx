import type { Metadata } from "next";
import { Globe } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { ProbashiApp } from "@/features/probashi/probashi-app";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata({ params }: PageProps<"/[lang]/probashi-form">): Promise<Metadata> {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = await getDictionary(lang);
  // Spread by link only (not in the site's menus): keep names and photos out of search engines. Link previews still work.
  return { ...pageMeta(lang, t, "probashi", "/probashi-form", t.probashi.title), robots: { index: false, follow: false } };
}

export default async function ProbashiFormPage({ params }: PageProps<"/[lang]/probashi-form">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = await getDictionary(lang);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the team's strings stay out of the public page
  const { staff, ...p } = t.probashi;
  const c = t.poster;
  return (
    <div className="space-y-3">
      <PageHero title={p.heading} subtitle={p.subtitle} Icon={Globe} />
      <ProbashiApp t={p} lang={lang} share={t.share} shareText={t.previews.probashi.title}
        crop={{ cropTitle: c.cropTitle, cropHint: c.cropHint, cancel: c.cancel, smaller: c.smaller, bigger: c.bigger, rotate: c.rotate, cropDone: c.cropDone }} />
    </div>
  );
}
