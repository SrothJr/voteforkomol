import type { Metadata } from "next";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";

const ogImage = { url: "/img/og-komol.jpg", width: 1200, height: 630 };

/**
 * Per-page link preview (WhatsApp, Messenger, Facebook): own title + description, the shared campaign image,
 * the page's own URL. `title` is the short browser-tab title (the layout appends the candidate's name).
 */
export function pageMeta(lang: Locale, t: Dictionary, page: keyof Dictionary["previews"], path: string, title: string): Metadata {
  const p = t.previews[page];
  const url = localePath(lang, path);
  return {
    title,
    description: p.description,
    alternates: { canonical: url, languages: { bn: localePath("bn", path), en: localePath("en", path) } },
    openGraph: {
      title: p.title, description: p.description, url, type: "website", locale: lang === "bn" ? "bn_BD" : "en_US",
      siteName: t.meta.title, images: [{ ...ogImage, alt: p.title }],
    },
    twitter: { card: "summary_large_image", title: p.title, description: p.description, images: [ogImage.url] },
  };
}
