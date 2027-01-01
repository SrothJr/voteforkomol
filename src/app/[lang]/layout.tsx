import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import "../globals.css";
import { isLocale, locales, localePath, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { site } from "@/lib/site";
import { defaultImage } from "@/lib/page-meta";
import { TopBar } from "@/components/top-bar";
import { BottomNav } from "@/components/bottom-nav";
import { WebAnalytics } from "@/components/web-analytics";
import { captureInstallEvent } from "@/features/install/install-prompt";
import { SiteFooter } from "@/components/site-footer";

const hind = localFont({
  variable: "--font-hind",
  display: "swap",
  src: [
    { path: "../../fonts/HindSiliguri-Regular.ttf", weight: "400" },
    { path: "../../fonts/HindSiliguri-Medium.ttf", weight: "500" },
    { path: "../../fonts/HindSiliguri-SemiBold.ttf", weight: "600" },
    { path: "../../fonts/HindSiliguri-Bold.ttf", weight: "700" },
  ],
});

// Display font for headings — also used by the poster canvas (see features/poster/compose.ts).
const baloo = localFont({
  variable: "--font-baloo",
  display: "swap",
  src: [{ path: "../../fonts/BalooDa2.ttf", weight: "400 800" }],
});

export const dynamicParams = false; // only /bn and /en exist

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = await getDictionary(lang);
  return {
    metadataBase: new URL(site.url),
    title: { default: t.meta.title, template: `%s · ${t.candidate.name}` },
    description: t.meta.description,
    verification: {
      google: site.googleVerification || undefined,
      other: site.bingVerification ? { "msvalidate.01": site.bingVerification } : undefined,
    },
    manifest: "/manifest.webmanifest", // a static file (free), not a route: browsers fetch it on every visit
    appleWebApp: { title: t.candidate.short, capable: true, statusBarStyle: "default" },
    alternates: { languages: { bn: localePath("bn"), en: localePath("en") } },
    openGraph: { title: t.meta.title, description: t.meta.description, images: [{ url: defaultImage, width: 1200, height: 630, alt: t.meta.title }], locale: lang === "bn" ? "bn_BD" : "en_US", type: "website" },
    twitter: { card: "summary_large_image", title: t.meta.title, description: t.meta.description, images: [defaultImage] },
  };
}

export const viewport: Viewport = {
  themeColor: "#0a7a35",
  width: "device-width",
  initialScale: 1,
};

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = await getDictionary(lang as Locale);

  return (
    <html lang={lang} className={`${hind.variable} ${baloo.variable}`}>
      <head>
        <link rel="preload" href="/fonts/bn-digits.woff2" as="font" type="font/woff2" crossOrigin="" />
        <script dangerouslySetInnerHTML={{ __html: captureInstallEvent }} />
      </head>
      <body className="min-h-dvh antialiased">
        <TopBar lang={lang} t={t} />
        <main className="mx-auto w-full max-w-xl pb-24">
          {children}
          <SiteFooter lang={lang} t={t} />
        </main>
        <BottomNav lang={lang} t={t.nav} />
        <WebAnalytics />
      </body>
    </html>
  );
}
