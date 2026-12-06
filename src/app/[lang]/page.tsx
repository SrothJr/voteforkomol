import Image from "next/image";
import Link from "next/link";
import { CalendarDays, ChevronRight, IdCard, ImagePlus, MapPin, UserRound, Landmark } from "lucide-react";
import { isLocale, localePath, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { Countdown } from "@/components/countdown";
import { ShareButton } from "@/components/share-button";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = await getDictionary(lang);
  const h = t.home;

  return (
    <div className="space-y-3 pb-4">
      {/* Profile header — the layout everyone knows from Facebook */}
      <section className="bg-card pb-4 shadow-sm sm:rounded-b-xl">
        <div className="relative h-36 overflow-hidden bg-gradient-to-br from-brand via-brand-dark to-[#04381a] sm:h-44">
          <div className="absolute -right-10 -top-16 size-56 rounded-full bg-flag/90 blur-[2px]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_120%,rgba(245,196,0,.35),transparent_55%)]" />
          <p className="absolute top-3 left-4 max-w-[55%] font-display text-[15px] leading-snug font-bold text-white/95 drop-shadow">
            {t.footer.line}
          </p>
        </div>
        <div className="relative z-10 -mt-16 flex flex-col items-center px-4 text-center">
          <Image
            src="/img/komol-avatar.webp" alt={t.candidate.name} width={144} height={144} priority
            className="size-36 rounded-full border-4 border-card bg-card object-cover shadow-md"
          />
          <h1 className="mt-2 font-display text-[28px] leading-tight font-extrabold">{t.candidate.name}</h1>
          <p className="mt-0.5 text-[17px] font-semibold text-brand">{t.candidate.role}</p>
          <p className="flex items-center gap-1 text-[15px] text-muted">
            <MapPin className="size-4 shrink-0" aria-hidden /> {t.candidate.area}
          </p>
          <div className="mt-4 grid w-full grid-cols-[1fr_auto] gap-2">
            <Link href={localePath(lang, "/poster")}
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand text-[17px] font-bold text-white shadow-sm active:bg-brand-dark">
              <ImagePlus className="size-5" aria-hidden /> {h.makePoster}
            </Link>
            <ShareButton label={h.share} text={t.meta.title} />
          </div>
        </div>
      </section>

      {/* Countdown */}
      <section className="mx-3 rounded-2xl bg-card p-4 shadow-sm">
        <h2 className="mb-3 text-[18px] font-bold">{h.countdownTitle}</h2>
        <Countdown lang={lang} t={h} />
        <p className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-gold-soft px-3 py-2.5 text-center font-display text-[19px] leading-tight font-bold text-[#3d2f00]">
          <CalendarDays className="size-5 shrink-0 text-[#8a6d00]" aria-hidden /> {h.electionDay}
        </p>
      </section>

      {/* Actions — a simple list like Facebook's menu */}
      <section className="mx-3 overflow-hidden rounded-2xl bg-card shadow-sm">
        <h2 className="px-4 pt-4 pb-2 text-[17px] font-bold">{h.whatToDo}</h2>
        <ul className="divide-y divide-line">
          <li>
            <Link href={localePath(lang, "/poster")} className="flex items-center gap-3 px-4 py-3 active:bg-page">
              <Image src="/templates/t1/thumb.webp" alt="" width={56} height={70} className="h-[70px] w-14 rounded-md object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{h.posterTitle}</span>
                <span className="block text-[15px] leading-snug text-muted">{h.posterDesc}</span>
              </span>
              <ChevronRight className="size-5 text-muted" aria-hidden />
            </Link>
          </li>
          <li>
            <Link href={localePath(lang, "/slip")} className="flex items-center gap-3 px-4 py-3 active:bg-page">
              <span className="flex size-14 items-center justify-center rounded-full bg-gold-soft text-[#8a6d00]"><IdCard className="size-7" aria-hidden /></span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 font-bold">{h.slipTitle}
                  <span className="rounded-full bg-chip px-2 py-0.5 text-xs font-semibold text-muted">{h.soon}</span>
                </span>
                <span className="block text-[15px] leading-snug text-muted">{h.slipDesc}</span>
              </span>
              <ChevronRight className="size-5 text-muted" aria-hidden />
            </Link>
          </li>
        </ul>
      </section>

      {/* About — only facts we know */}
      <section className="mx-3 rounded-2xl bg-card p-4 shadow-sm">
        <h2 className="mb-2 text-[17px] font-bold">{h.aboutTitle}</h2>
        <dl className="space-y-2.5 text-[16px]">
          {[
            [UserRound, h.aboutCandidate, t.candidate.name],
            [Landmark, h.aboutPost, h.aboutPostValue],
            [MapPin, h.aboutArea, t.candidate.area],
            [CalendarDays, h.aboutDate, h.electionDay],
          ].map(([Icon, label, value]) => {
            const I = Icon as typeof MapPin;
            return (
              <div key={label as string} className="flex items-start gap-3">
                <I className="mt-0.5 size-5 shrink-0 text-muted" aria-hidden />
                <div><dt className="sr-only">{label as string}</dt><dd><span className="text-muted">{label as string}: </span><span className={label === h.aboutDate ? "font-display text-[18px] font-bold" : "font-semibold"}>{value as string}</span></dd></div>
              </div>
            );
          })}
        </dl>
      </section>

      <p className="px-4 pt-2 text-center font-display text-[15px] font-semibold text-muted">{t.footer.line}</p>
    </div>
  );
}
