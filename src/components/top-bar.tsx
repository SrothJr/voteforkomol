import Link from "@/components/link";
import Image from "next/image";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { LangToggle } from "./lang-toggle";
import { ShareButton } from "./share-button";
import { SymbolWordmark } from "@/features/symbol/symbol-ui";
import { InstallButton } from "@/features/install/install-button";

export function TopBar({ lang, t }: { lang: Locale; t: Dictionary }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-xl items-center gap-2 px-3">
        <Link href={localePath(lang)} className="flex min-w-0 items-center gap-2">
          <Image src="/img/komol-avatar.webp" alt="" width={36} height={36} className="size-9 shrink-0 rounded-full ring-2 ring-brand/20" />
          <SymbolWordmark lang={lang} name={t.candidate.short} />
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <InstallButton variant="bar" t={t.install} shareLabels={t.share} homePath={localePath(lang)} />
          <ShareButton label={t.nav.share} text={t.meta.title} labels={t.share} iconOnly />
          <LangToggle lang={lang} label={t.nav.languageShort} title={t.nav.language} />
        </div>
      </div>
    </header>
  );
}
