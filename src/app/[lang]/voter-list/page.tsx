import type { Metadata } from "next";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { VoterListApp } from "@/features/voter-list/voter-list-app";
import { SlipTabs } from "@/features/voter-slip/slip-tabs";

export async function generateMetadata({ params }: PageProps<"/[lang]/voter-list">): Promise<Metadata> {
  const { lang } = await params;
  const t = await getDictionary((isLocale(lang) ? lang : "bn") as Locale);
  return { title: t.voterList.title, robots: { index: false, follow: false } };
}

// Static shell for campaign agents (not linked from the public menus). Asks for the password, then loads the
// voter list from /api/voter-list (personal data: never in the static page).
export default async function VoterListPage({ params }: PageProps<"/[lang]/voter-list">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = await getDictionary(lang);
  return (
    <>
      <SlipTabs lang={lang} active="list" t={t.slip} />
      <VoterListApp t={t.voterList} slip={t.slip} p={t.photocard} lang={lang} />
    </>
  );
}
