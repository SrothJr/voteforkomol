import { pageMeta } from "@/lib/page-meta";
import { IdCard, MessageSquareText, Phone } from "lucide-react";
import { SlipSearch } from "@/features/voter-slip/slip-search";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[lang]/slip">) {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "bn") as Locale;
  const t = await getDictionary(l);
  return pageMeta(l, t, "slip", "/slip", t.slip.title);
}

export default async function SlipPage({ params }: PageProps<"/[lang]/slip">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const dict = await getDictionary(lang);
  const t = dict.slip;

  return (
    <div className="space-y-3 p-3">
      <section className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-sm">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-[#8a6d00]"><IdCard className="size-6" aria-hidden /></span>
        <div className="min-w-0">
          <h1 className="font-display text-xl leading-tight font-extrabold">{t.title}</h1>
          <p className="text-[14px] leading-snug text-muted">{t.body}</p>
        </div>
      </section>
      <SlipSearch t={t} p={dict.photocard} lang={lang} />
      <section className="rounded-2xl bg-card p-4 shadow-sm">
        <h2 className="mb-3 font-bold">{t.meanwhile}</h2>
        <a href="sms:105?body=PC%20" className="flex items-center gap-3 rounded-lg bg-brand-soft p-3 active:opacity-80">
          <MessageSquareText className="size-6 shrink-0 text-brand" aria-hidden /><span className="font-semibold">{t.sms}</span>
        </a>
        <a href="tel:105" className="mt-2 flex items-center gap-3 rounded-lg bg-brand-soft p-3 active:opacity-80">
          <Phone className="size-6 shrink-0 text-brand" aria-hidden /><span className="font-semibold">{t.call}</span>
        </a>
      </section>
    </div>
  );
}
