import type { LucideIcon } from "lucide-react";
import { SymbolDisc } from "@/features/symbol/symbol-ui";

/** Green banner at the top of content pages — same look as the home cover, so the site feels like one app. */
export function PageHero({ title, subtitle, Icon }: { title: string; subtitle?: string; Icon: LucideIcon }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand via-brand-dark to-[#04381a] px-4 pt-5 pb-6 text-white shadow-sm sm:rounded-b-2xl">
      <div className="absolute -top-14 -right-12 size-44 rounded-full bg-flag/90" aria-hidden />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_130%,rgba(245,196,0,.35),transparent_55%)]" aria-hidden />
      <SymbolDisc className="absolute top-3 right-3 size-19 shadow-lg ring-3 ring-gold" />
      <div className="relative flex items-start gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
          <Icon className="size-7" aria-hidden />
        </span>
        <div className="min-w-0 pr-20">
          <h1 className="font-display text-[28px] leading-tight font-extrabold drop-shadow">{title}</h1>
          {subtitle && <p className="mt-1 text-[16px] leading-snug text-white/90">{subtitle}</p>}
        </div>
      </div>
    </section>
  );
}
