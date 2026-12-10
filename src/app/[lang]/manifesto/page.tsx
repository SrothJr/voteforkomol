import Image from "next/image";
import { pageMeta } from "@/lib/page-meta";
import Link from "@/components/link";
import { ChevronDown, ImagePlus, Quote, ScrollText } from "lucide-react";
import { isLocale, localePath, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { manifesto } from "@/content/manifesto";
import { formatNumber } from "@/lib/site";
import { PageHero } from "@/components/page-hero";
import { ShareButton } from "@/components/share-button";
import { priorityIcons } from "@/components/priority-icon";
import { OpenFromHash } from "@/components/open-from-hash";

export async function generateMetadata({ params }: PageProps<"/[lang]/manifesto">) {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "bn") as Locale;
  return pageMeta(l, await getDictionary(l), "manifesto", "/manifesto", manifesto[l].title);
}

export default async function ManifestoPage({ params }: PageProps<"/[lang]/manifesto">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = await getDictionary(lang);
  const m = manifesto[lang];

  return (
    <div className="space-y-3 pb-2">
      <OpenFromHash />
      <PageHero title={m.title} subtitle={m.tagline} Icon={ScrollText} />

      {/* Opening letter */}
      <section className="mx-3 rounded-2xl bg-card p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-3">
          <Image src="/img/komol-avatar.webp" alt="" width={48} height={48} className="size-12 rounded-full ring-2 ring-brand/20" />
          <div>
            <p className="font-bold leading-tight">{t.candidate.name}</p>
            <p className="text-[14px] text-muted">{t.pages.letter}</p>
          </div>
          <Quote className="ml-auto size-8 text-gold" aria-hidden />
        </div>
        <p className="font-display text-[19px] font-bold text-brand-dark">{m.greeting}</p>
        <p className="mb-2 font-semibold">{m.salam}</p>
        <div className="space-y-3 text-[17px] leading-relaxed">
          {m.intro.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
        </div>
      </section>

      {/* 12 priorities */}
      <section className="mx-3 rounded-2xl bg-card p-4 shadow-sm">
        <h2 className="font-display text-[22px] leading-tight font-extrabold">{m.prioritiesTitle}</h2>
        <p className="mb-3 text-[15px] text-muted">{t.pages.tapToRead}</p>
        <div className="space-y-2">
          {m.priorities.map((p, i) => {
            const Icon = priorityIcons[p.icon];
            return (
              <details key={p.icon} id={p.icon} className="group scroll-mt-20 rounded-xl border border-line bg-page/60 open:border-brand/40 open:bg-brand-soft/60">
                <summary className="flex cursor-pointer list-none items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
                  <span className="relative flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
                    <Icon className="size-6" aria-hidden />
                    <span className="absolute -top-1.5 -left-1.5 flex size-6 items-center justify-center rounded-full bg-gold font-display text-[13px] font-extrabold text-[#3d2f00] ring-2 ring-card">
                      {formatNumber(i + 1, lang)}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1 text-[17px] leading-snug font-bold">{p.title}</span>
                  <ChevronDown className="size-5 shrink-0 text-muted transition group-open:rotate-180" aria-hidden />
                </summary>
                <ul className="space-y-2 px-4 pb-4 pl-[4.25rem]">
                  {p.points.map((pt) => (
                    <li key={pt.slice(0, 24)} className="relative text-[16px] leading-relaxed before:absolute before:top-[0.7em] before:-left-4 before:size-2 before:rounded-full before:bg-brand">{pt}</li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </section>

      {/* How the work will start */}
      <section className="mx-3 rounded-2xl bg-card p-4 shadow-sm">
        <h2 className="font-display text-[22px] leading-tight font-extrabold">{m.planTitle}</h2>
        <p className="mb-4 text-[15px] text-muted">{t.pages.plan}</p>
        <ol className="relative space-y-5 border-l-2 border-dashed border-brand/30 pl-6">
          {m.plan.map((s, i) => (
            <li key={s.title} className="relative">
              <span className="absolute top-0 -left-[2.4rem] flex size-8 items-center justify-center rounded-full bg-brand font-display text-[15px] font-extrabold text-white ring-4 ring-card">
                {formatNumber(i + 1, lang)}
              </span>
              <h3 className="text-[17px] font-bold">{s.title}</h3>
              <p className="mt-1 text-[16px] leading-relaxed text-ink/90">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Pledge — closing letter */}
      <section className="mx-3 overflow-hidden rounded-2xl bg-gradient-to-br from-[#fffbea] to-gold-soft p-5 shadow-sm ring-1 ring-gold/40">
        <h2 className="font-display text-[22px] leading-tight font-extrabold text-[#5c4700]">{m.pledgeTitle}</h2>
        <p className="mt-2 font-display text-[18px] font-bold text-brand-dark">{m.greeting}</p>
        <div className="mt-2 space-y-3 text-[17px] leading-relaxed">
          {m.pledge.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
        </div>
        <div className="mt-5 flex items-end gap-3">
          <div className="flex-1">
            <p className="text-[15px] text-muted">{m.signoff}</p>
            <p className="font-display text-[22px] leading-tight font-extrabold text-ink">{m.signature[0]}</p>
            {m.signature.slice(1).map((s) => <p key={s} className="text-[15px] leading-snug text-ink/80">{s}</p>)}
          </div>
          <Image src="/img/komol-avatar.webp" alt={t.candidate.name} width={80} height={80} className="size-20 rounded-full border-4 border-white shadow-md" />
        </div>
        <p className="mt-4 rounded-xl bg-brand px-4 py-3 text-center font-display text-[17px] leading-snug font-bold text-white">{m.tagline}</p>
      </section>

      <div className="mx-3 grid grid-cols-[1fr_auto] gap-2">
        <Link href={localePath(lang, "/poster")}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand text-[17px] font-bold text-white shadow-sm active:bg-brand-dark">
          <ImagePlus className="size-5" aria-hidden /> {t.pages.makePoster}
        </Link>
        <ShareButton label={t.home.share} text={m.title} labels={t.share} />
      </div>
    </div>
  );
}
