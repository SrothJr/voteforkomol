import { templateAsset, templates } from "@/features/poster/templates";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/link";
import { CalendarDays, ChevronRight, IdCard, ImagePlus, MapPin, MessageSquareHeart, MessagesSquare, ScrollText, UserRound } from "lucide-react";
import { site } from "@/lib/site";
import { isLocale, localePath, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { Countdown, CountdownCompact } from "@/components/countdown";
import { ShareButton } from "@/components/share-button";
import { priorityIcons } from "@/components/priority-icon";
import { manifesto } from "@/content/manifesto";
import { biography } from "@/content/biography";
import { CandidateJsonLd } from "@/features/seo/json-ld";
import { InstallButton } from "@/features/install/install-button";
import { SymbolBanner, SymbolDisc, PlateOverlay, DiscOverlay } from "@/features/symbol/symbol-ui";
import { symbol } from "@/features/symbol/symbols";
import { symbolSpots } from "@/features/profile-frame/frames";
import { KomolFeed } from "@/features/komol-posts/komol-feed";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = await getDictionary(lang);
  // Search title only; the link preview keeps the layout's title and picture.
  return {
    title: { absolute: t.meta.searchTitle },
    description: t.meta.searchDescription,
    alternates: { canonical: localePath(lang), languages: { bn: localePath("bn"), en: localePath("en") } },
  };
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "bn") as Locale;
  const t = await getDictionary(lang);
  const h = t.home;
  const m = manifesto[lang];
  const b = biography[lang];

  return (
    <div className="space-y-3 pb-4">
      <CandidateJsonLd />
      {/* Profile header — the layout everyone knows from Facebook */}
      <section className="bg-card pb-4 shadow-sm sm:rounded-b-xl">
        <div className="relative h-36 overflow-hidden bg-gradient-to-br from-brand via-brand-dark to-[#04381a] sm:h-44">
          <div className="absolute -right-10 -top-16 size-56 rounded-full bg-flag/90 blur-[2px]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_120%,rgba(245,196,0,.35),transparent_55%)]" />
          <p className="absolute top-3 left-4 max-w-[52%] font-display text-[15px] leading-snug font-bold text-white/95 drop-shadow">
            {t.footer.line}
          </p>
          <div className="absolute top-3 right-3">
            <CountdownCompact lang={lang} t={h} />
          </div>
        </div>
        <div className="relative z-10 -mt-16 flex flex-col items-center px-4 text-center">
          <div className="relative">
            <Image
              src="/img/komol-avatar.webp" alt={t.candidate.name} width={144} height={144} priority
              className="size-36 rounded-full border-4 border-card bg-card object-cover shadow-md"
            />
            <SymbolDisc className="absolute -right-3 bottom-0 size-15 shadow-md ring-3 ring-gold" />
          </div>
          <h1 className="mt-2 font-display text-[28px] leading-tight font-extrabold">{t.candidate.name}</h1>
          <p className="mt-0.5 text-[17px] font-semibold text-brand">{t.candidate.role}</p>
          <p className="flex items-center gap-1 text-[15px] text-muted">
            <MapPin className="size-4 shrink-0" aria-hidden /> {t.candidate.area}
          </p>
          {symbol ? <SymbolBanner lang={lang} date={h.electionDay} className="mt-3.5 w-full" /> : <p className="mt-2 flex items-center gap-1.5 rounded-full bg-gold-soft px-3.5 py-1 font-display text-[15px] font-bold text-[#3d2f00]">
            <CalendarDays className="size-4 shrink-0 text-[#8a6d00]" aria-hidden /> {h.electionDay}
          </p>}
          <div className="mt-4 grid w-full grid-cols-[1fr_auto] gap-2">
            <Link href={localePath(lang, "/poster")}
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand text-[17px] font-bold text-white shadow-sm active:bg-brand-dark">
              <ImagePlus className="size-5" aria-hidden /> {h.makePoster}
            </Link>
            <ShareButton label={h.share} text={t.meta.title} labels={t.share} />
          </div>
          {/* Shortcuts — the sections further down, one tap away before the feed starts */}
          <nav className="mt-3 grid w-full grid-cols-4 gap-2" aria-label={h.whatToDo}>
            {[
              { href: "/manifesto", label: t.nav.manifesto, Icon: ScrollText, look: "bg-brand text-white" },
              // While কেন কমল? is paused the slot shows পরিচিতি (keeps the 4-column grid even).
              site.kenoKomolEnabled
                ? { href: "/keno-komol", label: t.nav.whyKomol, Icon: MessageSquareHeart, look: "bg-flag text-white" }
                : { href: "/about", label: t.nav.about, Icon: UserRound, look: "bg-flag text-white" },
              { href: "/slip", label: t.nav.slip, Icon: IdCard, look: "bg-gold text-[#3d2f00]" },
              { href: "/contact", label: t.nav.contact, Icon: MessagesSquare, look: "bg-[#1877f2] text-white" },
            ].map(({ href, label, Icon, look }) => (
              <Link key={href} href={localePath(lang, href)}
                className="flex flex-col items-center gap-1 rounded-xl bg-page px-1 py-2.5 text-[13.5px] leading-tight font-bold active:bg-chip">
                <span className={`flex size-10 items-center justify-center rounded-full shadow-sm ${look}`}><Icon className="size-5" aria-hidden /></span>
                {label}
              </Link>
            ))}
          </nav>
          <InstallButton variant="card" t={t.install} shareLabels={t.share} homePath={localePath(lang)} />
        </div>
      </section>

      {/* Komol's own messages (from the staff panel); hidden while there are none */}
      <KomolFeed hearts={t.hearts} t={t.komolFeed} card={t.photocard} lang={lang} name={t.candidate.name} role={t.candidate.role} />

      {/* Countdown */}
      <section className="mx-3 rounded-2xl bg-card p-4 shadow-sm">
        <h2 className="mb-3 text-[18px] font-bold">{h.countdownTitle}</h2>
        <Countdown lang={lang} t={h} />
        <p className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-gold-soft px-3 py-2.5 text-center font-display text-[19px] leading-tight font-bold text-[#3d2f00]">
          <CalendarDays className="size-5 shrink-0 text-[#8a6d00]" aria-hidden /> {h.electionDay}
        </p>
      </section>

      {/* Manifesto teaser — the 12 priorities at a glance */}
      <section className="mx-3 rounded-2xl bg-card p-4 shadow-sm">
        <div className="mb-1 flex items-center gap-2">
          <ScrollText className="size-6 text-brand" aria-hidden />
          <h2 className="font-display text-[22px] leading-tight font-extrabold">{m.title}</h2>
        </div>
        <p className="mb-3 text-[15px] leading-snug text-muted">{t.pages.manifestoTeaser}</p>
        <div className="grid grid-cols-3 gap-2">
          {m.priorities.map((p) => {
            const Icon = priorityIcons[p.icon];
            return (
              <Link key={p.icon} href={`${localePath(lang, "/manifesto")}#${p.icon}`}
                className="flex flex-col items-center gap-1.5 rounded-xl bg-brand-soft/70 px-1 py-3 text-center active:bg-brand-soft">
                <span className="flex size-10 items-center justify-center rounded-full bg-brand text-white"><Icon className="size-5" aria-hidden /></span>
                <span className="text-[13px] leading-tight font-semibold text-brand-dark">{p.short}</span>
              </Link>
            );
          })}
        </div>
        <Link href={localePath(lang, "/manifesto")}
          className="mt-3 flex h-12 items-center justify-center gap-2 rounded-xl bg-brand text-[17px] font-bold text-white active:bg-brand-dark">
          {t.pages.readManifesto} <ChevronRight className="size-5" aria-hidden />
        </Link>
      </section>

      {/* Actions — a simple list like Facebook's menu */}
      <section className="mx-3 overflow-hidden rounded-2xl bg-card shadow-sm">
        <h2 className="px-4 pt-4 pb-2 text-[17px] font-bold">{h.whatToDo}</h2>
        <ul className="divide-y divide-line">
          <li>
            <Link href={localePath(lang, "/poster")} className="flex items-center gap-3 px-4 py-3 active:bg-page">
              <span className="relative block h-[70px] w-14 shrink-0 overflow-hidden rounded-md">
                <Image src={templateAsset("n1", "thumb")} alt="" width={56} height={70} className="h-[70px] w-14 object-cover" />
                <PlateOverlay spec={templates[0].symbol} width={1080} height={1350} thumbRatio={0.8} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{h.posterTitle}</span>
                <span className="block text-[15px] leading-snug text-muted">{h.posterDesc}</span>
              </span>
              <ChevronRight className="size-5 text-muted" aria-hidden />
            </Link>
          </li>
          <li>
            <Link href={localePath(lang, "/poster/frame")} prefetch={false} className="flex items-center gap-3 px-4 py-3 active:bg-page">
              <span className="relative block size-14 shrink-0">
                <Image src="/frames/f5-thumb.webp" alt="" width={56} height={56} className="size-14 rounded-full bg-chip object-cover" />
                <DiscOverlay {...symbolSpots.f5} size={1080} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{h.frameTitle}</span>
                <span className="block text-[15px] leading-snug text-muted">{h.frameDesc}</span>
              </span>
              <ChevronRight className="size-5 text-muted" aria-hidden />
            </Link>
          </li>
          {site.kenoKomolEnabled && <li>
            <Link href={localePath(lang, "/keno-komol")} className="flex items-center gap-3 px-4 py-3 active:bg-page">
              <span className="flex size-14 items-center justify-center rounded-full bg-brand text-white"><MessageSquareHeart className="size-7" aria-hidden /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{t.keno.homeTitle}</span>
                <span className="block text-[15px] leading-snug text-muted">{t.keno.homeDesc}</span>
              </span>
              <ChevronRight className="size-5 text-muted" aria-hidden />
            </Link>
          </li>}
          <li>
            <Link href={localePath(lang, "/slip")} className="flex items-center gap-3 px-4 py-3 active:bg-page">
              <span className="flex size-14 items-center justify-center rounded-full bg-gold-soft text-[#8a6d00]"><IdCard className="size-7" aria-hidden /></span>
              <span className="min-w-0 flex-1">
                {site.voterSlipOpen ? (
                  <span className="block font-bold">{h.slipTitle}</span>
                ) : (
                  <span className="flex items-center gap-2 font-bold">{h.slipTitle}
                    <span className="rounded-full bg-chip px-2 py-0.5 text-xs font-semibold text-muted">{h.soon}</span>
                  </span>
                )}
                <span className="block text-[15px] leading-snug text-muted">{site.voterSlipOpen ? h.slipDesc : h.slipDescSoon}</span>
              </span>
              <ChevronRight className="size-5 text-muted" aria-hidden />
            </Link>
          </li>
          <li>
            <Link href={localePath(lang, "/contact")} className="flex items-center gap-3 px-4 py-3 active:bg-page">
              <span className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand"><MessagesSquare className="size-7" aria-hidden /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{t.contact.title}</span>
                <span className="block text-[15px] leading-snug text-muted">{t.contact.subtitle}</span>
              </span>
              <ChevronRight className="size-5 text-muted" aria-hidden />
            </Link>
          </li>
        </ul>
      </section>

      {/* About teaser */}
      <section className="mx-3 overflow-hidden rounded-2xl bg-card shadow-sm">
        <div className="flex items-center gap-3 p-4 pb-3">
          <Image src="/img/komol-avatar.webp" alt="" width={56} height={56} className="size-14 rounded-full ring-2 ring-brand/20" />
          <div className="min-w-0">
            <h2 className="font-display text-[20px] leading-tight font-extrabold">{b.title}</h2>
            <p className="text-[15px] leading-snug text-muted">{t.pages.aboutTeaser}</p>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-2 px-4">
          {b.facts.map((f) => (
            <div key={f.label} className="rounded-xl bg-page px-3 py-2">
              <dt className="text-[13px] font-semibold text-muted">{f.label}</dt>
              <dd className="font-display text-[16px] leading-snug font-bold text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
        <Link href={localePath(lang, "/about")} className="mt-3 flex items-center justify-between border-t border-line px-4 py-3 font-bold text-brand active:bg-page">
          {t.pages.readAbout} <ChevronRight className="size-5" aria-hidden />
        </Link>
      </section>
    </div>
  );
}
