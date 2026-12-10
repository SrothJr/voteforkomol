"use client";

import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { switchLocalePath, type Locale } from "@/i18n/config";

export function LangToggle({ lang, label, title }: { lang: Locale; label: string; title: string }) {
  const pathname = usePathname() ?? "/";
  const to: Locale = lang === "bn" ? "en" : "bn";
  return (
    <Link
      href={switchLocalePath(pathname, to)}
      hrefLang={to}
      aria-label={title}
      title={title}
      className="flex h-10 min-w-10 items-center justify-center rounded-full bg-chip px-3 text-[15px] font-bold text-ink active:bg-chip-hover"
    >
      {label}
    </Link>
  );
}
