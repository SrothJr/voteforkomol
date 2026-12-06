export const locales = ["bn", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "bn";

export const isLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

/** Build a link for the given locale. Bangla lives at the root, English under /en. */
export function localePath(lang: Locale, path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (lang === defaultLocale) return clean;
  return clean === "/" ? `/${lang}` : `/${lang}${clean}`;
}

/** Swap the locale of the current pathname (used by the language toggle). */
export function switchLocalePath(pathname: string, to: Locale): string {
  return localePath(to, stripLocale(pathname));
}

/** Path without any locale prefix ("/bn/poster", "/en/poster", "/poster" → "/poster"). */
export function stripLocale(pathname: string): string {
  const parts = pathname.split("/");
  if (parts[1] && isLocale(parts[1])) return `/${parts.slice(2).join("/")}`.replace(/\/$/, "") || "/";
  return pathname || "/";
}
