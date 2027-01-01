import type { Metadata } from "next";
import { localePath, type Locale } from "@/i18n/config";
import { symbol } from "@/features/symbol/symbols";
import type { Dictionary } from "@/i18n/get-dictionary";

const size = { width: 1200, height: 630 };
/** Pictures with the election symbol live in a folder named after it; the plain ones are for "no symbol". */
const og = (name: string) => (symbol ? `/img/og/${symbol.id}/${name}.jpg` : `/img/og-${name}.jpg`);
export const defaultImage = og("komol");
/** Pages with their own preview picture. Facebook/WhatsApp cache by address: rename the file when the picture changes. */
const pageImages: Partial<Record<keyof Dictionary["previews"], Record<Locale, string>>> = {
  keno: { bn: og("keno-bn"), en: og("keno-en") },
  probashi: { bn: og("probashi-bn"), en: og("probashi-en") },
};

/**
 * Per-page link preview (WhatsApp, Messenger, Facebook): own title + description, its own picture (pageImages) or the shared campaign one,
 * the page's own URL. `title` is the short browser-tab title (the layout appends the candidate's name).
 */
export function pageMeta(lang: Locale, t: Dictionary, page: keyof Dictionary["previews"], path: string, title: string): Metadata {
  const p = t.previews[page];
  const url = localePath(lang, path);
  const image = pageImages[page]?.[lang] ?? defaultImage;
  return {
    title,
    description: p.description,
    alternates: { canonical: url, languages: { bn: localePath("bn", path), en: localePath("en", path) } },
    openGraph: {
      title: p.title, description: p.description, url, type: "website", locale: lang === "bn" ? "bn_BD" : "en_US",
      siteName: t.meta.title, images: [{ url: image, ...size, alt: p.title }],
    },
    twitter: { card: "summary_large_image", title: p.title, description: p.description, images: [image] },
  };
}
