import Link from "@/components/link";
import { pageMeta } from "@/lib/page-meta";
import { IdCard, MessageSquareText, Phone, ImagePlus } from "lucide-react";
import { isLocale, localePath, type Locale } from "@/i18n/config";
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
  const t = (await getDictionary(lang)).slip;

  return (
    <div className="space-y-3 p-3">
      <section className="rounded-2xl bg-card p-5 text-center shadow-sm">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-gold-soft text-[#8a6d00]"><IdCard className="size-8" aria-hidden /></span>
        <h1 className="mt-3 font-display text-2xl font-extrabold">{t.title}</h1>
        <p className="mt-2 text-muted">{t.body}</p>
      </section>
      <section className="rounded-2xl bg-card p-4 shadow-sm">
        <h2 className="mb-3 font-bold">{t.meanwhile}</h2>
        <a href="sms:105?body=PC%20" className="flex items-center gap-3 rounded-lg bg-brand-soft p-3 active:opacity-80">
          <MessageSquareText className="size-6 shrink-0 text-brand" aria-hidden /><span className="font-semibold">{t.sms}</span>
        </a>
        <a href="tel:105" className="mt-2 flex items-center gap-3 rounded-lg bg-brand-soft p-3 active:opacity-80">
          <Phone className="size-6 shrink-0 text-brand" aria-hidden /><span className="font-semibold">{t.call}</span>
        </a>
      </section>
      <Link href={localePath(lang, "/poster")}
        className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand font-bold text-white active:bg-brand-dark">
        <ImagePlus className="size-5" aria-hidden /> {t.back}
      </Link>
    </div>
  );
}
