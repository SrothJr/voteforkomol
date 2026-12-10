import { ClipboardPen, ExternalLink, Images, Phone, Video, MessagesSquare } from "lucide-react";
import { pageMeta } from "@/lib/page-meta";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { social } from "@/content/contact";
import { PageHero } from "@/components/page-hero";
import { PhoneList, SocialList } from "@/components/contact-links";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "bn") as Locale;
  const t = await getDictionary(l);
  return pageMeta(l, t, "contact", "/contact", t.contact.title);
}

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = (await getDictionary(lang)).contact;

  return (
    <div className="space-y-3 pb-2">
      <PageHero title={t.title} subtitle={t.subtitle} Icon={MessagesSquare} />

      <section className="mx-3 rounded-2xl bg-card p-4 shadow-sm">
        <h2 className="mb-3 flex items-center gap-2 text-[19px] font-bold"><Phone className="size-5 text-brand" aria-hidden /> {t.callTitle}</h2>
        <PhoneList lang={lang} t={t} />
      </section>

      <section className="mx-3 rounded-2xl bg-card px-4 pt-4 pb-1 shadow-sm">
        <h2 className="text-[19px] font-bold">{t.socialTitle}</h2>
        <SocialList t={t} />
      </section>

      <section className="mx-3 overflow-hidden rounded-2xl bg-gradient-to-br from-brand to-brand-dark p-5 text-white shadow-sm">
        <h2 className="flex items-center gap-2 font-display text-[22px] font-extrabold"><ClipboardPen className="size-6" aria-hidden /> {t.supportTitle}</h2>
        <p className="mt-1 text-[16px] leading-snug text-white/90">{t.supportDesc}</p>
        <a href={social.supportForm} {...ext}
          className="mt-4 flex h-12 items-center justify-center gap-2 rounded-xl bg-white text-[17px] font-bold text-brand-dark shadow-sm active:bg-white/90">
          {t.supportBtn} <ExternalLink className="size-4" aria-hidden />
        </a>
      </section>

      <section className="mx-3 rounded-2xl bg-card p-4 shadow-sm">
        <h2 className="text-[19px] font-bold">{t.galleryTitle}</h2>
        <p className="mb-3 text-[15px] text-muted">{t.galleryDesc}</p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { href: social.galleryPhotos, label: t.photos, Icon: Images, tone: "bg-gold-soft text-[#8a6d00]" },
            { href: social.galleryVideos, label: t.videos, Icon: Video, tone: "bg-[#fde8e8] text-flag" },
          ].map(({ href, label, Icon, tone }) => (
            <a key={href} href={href} {...ext} className="flex flex-col items-center gap-2 rounded-xl border border-line py-4 font-bold active:bg-page">
              <span className={`flex size-12 items-center justify-center rounded-full ${tone}`}><Icon className="size-6" aria-hidden /></span>
              {label}
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
