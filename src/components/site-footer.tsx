import Link from "@/components/link";
import { CircleHelp, MessagesSquare, Phone, ShieldCheck } from "lucide-react";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { phones } from "@/content/contact";
import { InstallButton } from "@/features/install/install-button";
import { SymbolSignoff } from "@/features/symbol/symbol-ui";
import { SocialIcons } from "./contact-links";

const DEV_URL = "https://srothjr.github.io/contact?utm_source=voteforkomol&utm_medium=footer";

/** Same footer on every page: who, where, social links, phone numbers. */
export function SiteFooter({ lang, t }: { lang: Locale; t: Dictionary }) {
  return (
    <footer className="mx-3 mt-6 mb-2 rounded-2xl bg-card px-4 py-5 text-center shadow-sm">
      <p className="font-display text-[20px] leading-tight font-extrabold">{t.candidate.name}</p>
      <p className="text-[15px] font-semibold text-brand">{t.candidate.role}</p>
      <p className="mb-4 text-[14px] text-muted">{t.candidate.area}</p>
      <SymbolSignoff lang={lang} className="mb-5" />
      <SocialIcons t={t.contact} />
      <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[15px]">
        {phones.map((p) => (
          <a key={p.tel} href={`tel:${p.tel}`} className="flex items-center gap-1 font-display font-semibold text-brand-dark">
            <Phone className="size-4" aria-hidden /> {p.display[lang]}
          </a>
        ))}
      </div>
      <Link href={localePath(lang, "/contact")}
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[17px] font-bold text-white shadow-sm active:bg-brand-dark">
        <MessagesSquare className="size-5" aria-hidden /> {t.pages.contactUs}
      </Link>
      <InstallButton variant="footer" t={t.install} shareLabels={t.share} homePath={localePath(lang)} />
      <div className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[14px] font-semibold text-muted">
        <Link href={localePath(lang, "/faq")} className="inline-flex items-center gap-1 underline underline-offset-4">
          <CircleHelp className="size-4" aria-hidden /> {t.faq.title}
        </Link>
        <Link href={localePath(lang, "/privacy")} className="inline-flex items-center gap-1 underline underline-offset-4">
          <ShieldCheck className="size-4" aria-hidden /> {t.privacy.link}
        </Link>
      </div>
      <p className="mt-3 border-t border-line pt-3 font-display text-[14px] font-semibold text-muted">{t.footer.line}</p>
      {/* Developer credit: one quiet line, nofollow (credit links shouldn't pass ranking), new tab. */}
      <a href={DEV_URL} target="_blank" rel="nofollow noopener"
        className="mt-2 inline-block py-1 text-[12px] text-muted/80">
        {t.footer.creditBy} <span className="font-semibold underline underline-offset-2">SrothJr</span> · {t.footer.creditAsk}
      </a>
    </footer>
  );
}
