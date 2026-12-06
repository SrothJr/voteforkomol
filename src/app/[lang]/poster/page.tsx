import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { PosterMaker } from "@/features/poster/poster-maker";

export async function generateMetadata({ params }: PageProps<"/[lang]/poster">) {
  const { lang } = await params;
  const t = await getDictionary((isLocale(lang) ? lang : "bn") as Locale);
  return { title: t.poster.title, description: t.poster.subtitle };
}

export default async function PosterPage({ params }: PageProps<"/[lang]/poster">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = await getDictionary(lang);
  return <PosterMaker t={t.poster} lang={lang} />;
}
