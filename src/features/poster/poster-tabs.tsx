import clsx from "clsx";
import { CircleUserRound, ImagePlus } from "lucide-react";
import Link from "@/components/link";
import { localePath, type Locale } from "@/i18n/config";

/** Switch between the two things people can make: a poster or a framed profile picture. */
export function PosterTabs({ lang, active, t }: { lang: Locale; active: "poster" | "frame"; t: { tabPoster: string; tabFrame: string } }) {
  const tabs = [
    { id: "poster", href: "/poster", label: t.tabPoster, Icon: ImagePlus },
    { id: "frame", href: "/poster/frame", label: t.tabFrame, Icon: CircleUserRound },
  ] as const;
  return (
    <nav className="px-3 pt-3">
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
