import { ShieldCheck } from "lucide-react";
import { pageMeta } from "@/lib/page-meta";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { PageHero } from "@/components/page-hero";
import { PhoneList } from "@/components/contact-links";

export async function generateMetadata({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "bn") as Locale;
  const t = await getDictionary(l);
  return pageMeta(l, t, "privacy", "/privacy", t.privacy.title);
}

export default async function PrivacyPage({ params }: PageProps<"/[lang]/privacy">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = await getDictionary(lang);

  return (
    <div className="space-y-3 pb-2">
      <PageHero title={t.privacy.title} subtitle={t.privacy.subtitle} Icon={ShieldCheck} />
      <section className="mx-3 divide-y divide-line rounded-2xl bg-card px-4 shadow-sm">
        {t.privacy.items.map((item) => (
          <div key={item.title} className="py-4">
            <h2 className="text-[18px] font-bold">{item.title}</h2>
            <p className="mt-1 text-[16px] leading-relaxed text-ink/90">{item.body}</p>
          </div>
        ))}
      </section>
      <section className="mx-3 rounded-2xl bg-card p-4 shadow-sm">
        <PhoneList lang={lang} t={t.contact} />
      </section>
    </div>
  );
}
