import type { Metadata } from "next";
import { ProbashiStaff } from "@/features/probashi/probashi-staff";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[lang]/probashi-list">): Promise<Metadata> {
  const { lang } = await params;
  const t = await getDictionary((isLocale(lang) ? lang : "bn") as Locale);
  return { title: t.probashi.staff.title, robots: { index: false, follow: false } };
}

// Static shell for the team (same login as /admin); the data comes from /api/admin/probashi.
export default async function ProbashiListPage({ params }: PageProps<"/[lang]/probashi-list">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = await getDictionary(lang);
  return <ProbashiStaff t={t.probashi} admin={t.admin} lang={lang} />;
}
