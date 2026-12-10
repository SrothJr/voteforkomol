"use client";

import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { House, ImagePlus, MessageSquareHeart, MessagesSquare, ScrollText, UserRound } from "lucide-react";
import clsx from "clsx";
import { localePath, stripLocale, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { site } from "@/lib/site";

// Big, labelled tabs at thumb height — like the Facebook app.
export function BottomNav({ lang, t }: { lang: Locale; t: Dictionary["nav"] }) {
  const pathname = usePathname() ?? "/";
  // Server sees the rewritten "/bn/..." path, the browser sees "/..." — compare without the prefix.
  const rest = stripLocale(pathname);
  const tabs = [
    { href: "/", label: t.home, Icon: House, active: rest === "/" },
    { href: "/manifesto", label: t.manifesto, Icon: ScrollText, active: rest.startsWith("/manifesto") },
    { href: "/poster", label: t.poster, Icon: ImagePlus, active: rest.startsWith("/poster") },
    { href: "/about", label: t.about, Icon: UserRound, active: rest.startsWith("/about") },
    // কেন কমল? replaced যোগাযোগ here (6 tabs don't fit at 390px); contact stays in the footer and the home menu.
    // While the wall is paused (site.kenoKomolEnabled), the যোগাযোগ tab is back.
    site.kenoKomolEnabled
      ? { href: "/keno-komol", label: t.whyKomol, Icon: MessageSquareHeart, active: rest.startsWith("/keno-komol") }
      : { href: "/contact", label: t.contact, Icon: MessagesSquare, active: rest.startsWith("/contact") },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card pb-safe">
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {tabs.map(({ href, label, Icon, active }) => (
          <li key={href}>
            <Link
              href={localePath(lang, href)}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "relative flex flex-col items-center gap-0.5 pt-2 pb-1 text-[12.5px] leading-tight font-semibold whitespace-nowrap",
                active ? "text-brand" : "text-muted",
              )}
            >
              {active && <span className="absolute inset-x-3 top-0 h-[3px] rounded-b bg-brand" />}
              <Icon className="size-6" strokeWidth={active ? 2.4 : 2} aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
