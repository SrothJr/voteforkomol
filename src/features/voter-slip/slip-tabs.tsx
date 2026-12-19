import clsx from "clsx";
import { IdCard, LockKeyhole } from "lucide-react";
import Link from "@/components/link";
import { localePath, type Locale } from "@/i18n/config";

/** ভোটার স্লিপ section: the public slip search, and the password-protected voter list for the campaign team. */
export function SlipTabs({ lang, active, t }: { lang: Locale; active: "slip" | "list"; t: { tabMine: string; tabList: string } }) {
  const tabs = [
    { id: "slip", href: "/slip", label: t.tabMine, Icon: IdCard },
    { id: "list", href: "/voter-list", label: t.tabList, Icon: LockKeyhole },
  ] as const;
  return (
    <nav className="px-3 pt-3" data-testid="slip-tabs">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-chip p-1">
        {tabs.map(({ id, href, label, Icon }) => (
          // prefetch off: one worker request less per visit (free plan)
          <Link key={id} href={localePath(lang, href)} prefetch={false} aria-current={id === active ? "page" : undefined}
            className={clsx("flex h-11 items-center justify-center gap-2 rounded-lg text-[16px] font-bold",
              id === active ? "bg-card text-brand shadow-sm" : "text-muted active:bg-chip-hover")}>
            <Icon className="size-5" aria-hidden /> {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
