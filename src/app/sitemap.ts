import type { MetadataRoute } from "next";
import { localePath } from "@/i18n/config";
import { site } from "@/lib/site";

/** Public pages for search engines, Bangla + English. Staff, voter list and paused pages stay out. Add new public pages here. */
const paths = [
  "/", "/about", "/manifesto", "/faq",
  ...(site.kenoKomolEnabled ? ["/keno-komol"] : []),
  "/probashi-form", "/contact", "/poster", "/poster/frame",
  ...(site.voterSlipOpen ? ["/slip"] : []),
  "/privacy",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (lang: "bn" | "en", p: string) => new URL(localePath(lang, p), site.url).href;
  return paths.flatMap((p) => (["bn", "en"] as const).map((lang) => ({
    url: url(lang, p), alternates: { languages: { bn: url("bn", p), en: url("en", p) } },
  })));
}
