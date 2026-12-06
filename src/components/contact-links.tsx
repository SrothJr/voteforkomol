import { ChevronRight, Phone } from "lucide-react";
import clsx from "clsx";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { phones, social } from "@/content/contact";
import { FacebookIcon, YouTubeIcon } from "./brand-icons";

type T = Dictionary["contact"];
const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Big tap-to-call rows. */
export function PhoneList({ lang, t }: { lang: Locale; t: T }) {
  return (
    <ul className="space-y-2">
      {phones.map((p) => (
        <li key={p.tel}>
          <a href={`tel:${p.tel}`} className="flex items-center gap-3 rounded-xl bg-brand-soft p-3 active:opacity-80">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-white"><Phone className="size-5" aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-muted">{t.phoneLabel}</span>
              <span className="block font-display text-[21px] leading-tight font-bold tracking-wide text-ink">{p.display[lang]}</span>
            </span>
            <span className="rounded-full bg-brand px-4 py-2 text-[15px] font-bold text-white">{t.call}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Facebook profile, Facebook page, YouTube — list rows like Facebook's own menus. */
export function SocialList({ t }: { t: T }) {
  const rows = [
    { href: social.facebookProfile, title: t.fbProfile, sub: t.fbProfileSub, bg: "bg-[#1877f2]", icon: <FacebookIcon className="size-6" /> },
    { href: social.facebookPage, title: t.fbPage, sub: t.fbPageSub, bg: "bg-[#1877f2]", icon: <FacebookIcon className="size-6" /> },
    { href: social.youtube, title: t.youtube, sub: t.youtubeSub, bg: "bg-[#ff0000]", icon: <YouTubeIcon className="size-6" /> },
  ];
  return (
    <ul className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.href}>
          <a href={r.href} {...ext} className="flex items-center gap-3 py-3 active:opacity-70">
            <span className={clsx("flex size-11 shrink-0 items-center justify-center rounded-full text-white", r.bg)}>{r.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{r.title}</span>
              <span className="block text-[14px] text-muted">{r.sub}</span>
            </span>
            <ChevronRight className="size-5 text-muted" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Compact round icons (footer). */
export function SocialIcons({ t }: { t: T }) {
  const items = [
    { href: social.facebookProfile, label: `${t.fbProfile} — ${t.fbProfileSub}`, caption: t.fbProfileSub, bg: "bg-[#1877f2]", icon: <FacebookIcon className="size-5" /> },
    { href: social.facebookPage, label: `${t.fbPage} — ${t.fbPageSub}`, caption: t.fbPageSub, bg: "bg-[#1877f2]", icon: <FacebookIcon className="size-5" /> },
    { href: social.youtube, label: `${t.youtube} — ${t.youtubeSub}`, caption: t.youtubeSub, bg: "bg-[#ff0000]", icon: <YouTubeIcon className="size-5" /> },
  ];
  return (
    <div className="flex justify-center gap-5">
      {items.map((i) => (
        <a key={i.href} href={i.href} {...ext} aria-label={i.label} title={i.label} className="flex w-20 flex-col items-center gap-1 active:scale-95">
          <span className={clsx("flex size-11 items-center justify-center rounded-full text-white shadow-sm", i.bg)}>{i.icon}</span>
          <span className="text-[12.5px] leading-tight font-semibold text-muted">{i.caption}</span>
        </a>
      ))}
    </div>
  );
}
