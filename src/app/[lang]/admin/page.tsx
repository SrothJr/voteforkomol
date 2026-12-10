import type { Metadata } from "next";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { AdminApp } from "@/features/admin/admin-app";

export async function generateMetadata({ params }: PageProps<"/[lang]/admin">): Promise<Metadata> {
  const { lang } = await params;
  const t = await getDictionary((isLocale(lang) ? lang : "bn") as Locale);
  return { title: t.admin.title, robots: { index: false, follow: false } };
}

// Static shell; the panel itself runs in the browser against /api/admin.
export default async function AdminPage({ params }: PageProps<"/[lang]/admin">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = await getDictionary(lang);
  return <AdminApp t={t.admin} feed={t.komolFeed} keno={t.keno} lang={lang} candidate={{ name: t.candidate.name, role: t.candidate.role }} />;
}
