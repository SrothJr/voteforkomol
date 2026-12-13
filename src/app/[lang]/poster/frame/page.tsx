import { isLocale, type Locale } from "@/i18n/config";
import { pageMeta } from "@/lib/page-meta";
import { getDictionary } from "@/i18n/get-dictionary";
import { PosterTabs } from "@/features/poster/poster-tabs";
import { FrameMaker } from "@/features/profile-frame/frame-maker";

export async function generateMetadata({ params }: PageProps<"/[lang]/poster/frame">) {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "bn") as Locale;
  const t = await getDictionary(l);
  return pageMeta(l, t, "frame", "/poster/frame", t.frame.title);
}

export default async function FramePage({ params }: PageProps<"/[lang]/poster/frame">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = await getDictionary(lang);
  return (
    <>
      <PosterTabs lang={lang} active="frame" t={t.frame} />
      <FrameMaker t={t.frame} p={t.poster} lang={lang} />
    </>
  );
}
