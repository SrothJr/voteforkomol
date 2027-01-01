import Image from "next/image";
import { pageMeta } from "@/lib/page-meta";
import Link from "@/components/link";
import { Award, BookOpen, Flag, GraduationCap, HandHeart, HeartHandshake, ScrollText, UsersRound, type LucideIcon } from "lucide-react";
import { isLocale, localePath, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { CandidateJsonLd } from "@/features/seo/json-ld";
import { SymbolDisc } from "@/features/symbol/symbol-ui";
import { biography, type BioIcon } from "@/content/biography";

const icons: Record<BioIcon, LucideIcon> = {
  family: UsersRound, education: GraduationCap, service: HandHeart, politics: Flag, humanitarian: HeartHandshake, leadership: Award,
};

export async function generateMetadata({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  const l = (isLocale(lang) ? lang : "bn") as Locale;
  return pageMeta(l, await getDictionary(l), "about", "/about", biography[l].title);
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = await getDictionary(lang);
  const b = biography[lang];

  return (
    <div className="space-y-3 pb-2">
      <CandidateJsonLd />
      {/* Portrait header */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand via-brand-dark to-[#04381a] px-4 pt-6 text-white shadow-sm sm:rounded-b-2xl">
        <div className="absolute -top-10 right-[-3rem] size-64 rounded-full bg-flag/90" aria-hidden />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_120%,rgba(245,196,0,.35),transparent_55%)]" aria-hidden />
        <div className="relative grid grid-cols-[1fr_auto] items-end gap-2">
          <div className="pb-6">
            <p className="text-[15px] font-semibold text-gold">{b.title}</p>
            <h1 className="font-display text-[28px] leading-[1.15] font-extrabold drop-shadow">{t.candidate.name}</h1>
            <p className="mt-1 text-[16px] font-semibold text-white/95">{t.candidate.role}</p>
            <p className="mt-2 text-[15px] leading-snug text-white/85">{b.lead}</p>
          </div>
          <Image src="/img/komol-cutout.webp" alt={t.candidate.name} width={150} height={210} priority
            className="h-[210px] w-auto object-contain object-bottom drop-shadow-[0_0_14px_rgba(255,255,255,.45)]" />
        </div>
        <SymbolDisc className="absolute right-3 bottom-3 size-17 shadow-lg ring-3 ring-gold" />
      </section>

      {/* Quick facts */}
      <section className="mx-3 grid grid-cols-2 gap-2">
        {b.facts.map((f) => (
          <div key={f.label} className="rounded-2xl bg-card p-3 shadow-sm">
            <p className="text-[14px] font-semibold text-muted">{f.label}</p>
            <p className="font-display text-[18px] leading-snug font-bold text-brand-dark">{f.value}</p>
          </div>
        ))}
      </section>

      {/* Highlight */}
      <p className="mx-3 flex items-start gap-3 rounded-2xl bg-gold-soft p-4 text-[16px] leading-snug font-semibold text-[#4d3b00] ring-1 ring-gold/40">
        <Award className="mt-0.5 size-6 shrink-0 text-[#b38900]" aria-hidden /> {b.highlight}
      </p>

      {/* Timeline */}
      <section className="mx-3 rounded-2xl bg-card p-4 shadow-sm">
        <h2 className="mb-4 font-display text-[22px] leading-tight font-extrabold">{b.timelineTitle}</h2>
        <ol className="relative space-y-4 border-l-2 border-brand/25 pl-5">
          {b.timeline.map((e) => (
            <li key={e.year} className="relative">
              <span className="absolute top-1.5 -left-[1.69rem] size-3.5 rounded-full bg-brand ring-4 ring-brand-soft" aria-hidden />
              <p className="font-display text-[17px] leading-tight font-extrabold text-brand">{e.year}</p>
              <p className="text-[16px] leading-snug">{e.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Full story */}
      {b.sections.map((s) => {
        const Icon = icons[s.icon];
        return (
          <section key={s.icon} className="mx-3 rounded-2xl bg-card p-4 shadow-sm">
            <h2 className="mb-3 flex items-center gap-3 text-[19px] leading-snug font-bold">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><Icon className="size-5" aria-hidden /></span>
              {s.title}
            </h2>
            <div className="space-y-3 text-[17px] leading-relaxed">
              {s.paragraphs.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
            </div>
          </section>
        );
      })}

      <section className="mx-3 rounded-2xl bg-brand-soft p-4 shadow-sm ring-1 ring-brand/15">
        <h2 className="mb-2 flex items-center gap-2 text-[19px] font-bold text-brand-dark"><BookOpen className="size-5" aria-hidden /> {b.closingTitle}</h2>
        <div className="space-y-3 text-[17px] leading-relaxed">
          {b.closing.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
        </div>
      </section>

      <Link href={localePath(lang, "/manifesto")}
        className="mx-3 flex h-12 items-center justify-center gap-2 rounded-xl bg-brand text-[17px] font-bold text-white shadow-sm active:bg-brand-dark">
        <ScrollText className="size-5" aria-hidden /> {t.pages.readManifesto}
      </Link>
    </div>
  );
}
