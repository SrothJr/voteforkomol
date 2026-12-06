"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, ImagePlus, IdCard } from "lucide-react";
import clsx from "clsx";
import { localePath, stripLocale, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";

// Big, labelled tabs at thumb height — like the Facebook app.
export function BottomNav({ lang, t }: { lang: Locale; t: Dictionary["nav"] }) {
  const pathname = usePathname() ?? "/";
  // Server sees the rewritten "/bn/..." path, the browser sees "/..." — compare without the prefix.
  const rest = stripLocale(pathname);
  const tabs = [
    { href: "/", label: t.home, Icon: House, active: rest === "/" },
    { href: "/poster", label: t.poster, Icon: ImagePlus, active: rest.startsWith("/poster") },
    { href: "/slip", label: t.slip, Icon: IdCard, active: rest.startsWith("/slip") },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card pb-safe">
      <ul className="mx-auto grid max-w-xl grid-cols-3">
        {tabs.map(({ href, label, Icon, active }) => (
          <li key={href}>
            <Link
              href={localePath(lang, href)}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "relative flex flex-col items-center gap-0.5 pt-2 pb-1 text-[13px] font-semibold",
                active ? "text-brand" : "text-muted",
              )}
            >
              {active && <span className="absolute inset-x-6 top-0 h-[3px] rounded-b bg-brand" />}
              <Icon className="size-6" strokeWidth={active ? 2.4 : 2} aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
