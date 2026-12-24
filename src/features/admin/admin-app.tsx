"use client";

import { useCallback, useEffect, useState } from "react";
import { BarChart3, ChevronRight, Clock, Globe, LogOut, Megaphone, UserCog, Users } from "lucide-react";
import Link from "@/components/link";
import { localePath } from "@/i18n/config";
import clsx from "clsx";
import { api, type StaffUser } from "./api";
import { Card, type AdminT } from "./ui";
import { toBnDigits } from "@/lib/site";
import { LoginForm } from "./login-form";
import { TeamTab } from "./team-tab";
import { AccountTab } from "./account-tab";
import { KomolTab } from "./komol-tab";
import { PendingTab } from "./pending-tab";
import { StatsTab } from "./stats-tab";
import type { Dictionary } from "@/i18n/dictionaries/bn";

type Tab = "pending" | "komol" | "stats" | "team" | "account";

/** Staff panel: login screen, then tabs. Everything talks to /api/admin (session cookie). */
export function AdminApp({ t, feed, keno, lang, candidate }: {
  t: AdminT; feed: Dictionary["komolFeed"]; keno: Dictionary["keno"]; lang: "bn" | "en"; candidate: { name: string; role: string };
}) {
  const [me, setMe] = useState<StaffUser | null | undefined>(undefined); // undefined = checking
  const [tab, setTab] = useState<Tab>("pending");
  const [pending, setPending] = useState(0);
  const onCount = useCallback((n: number) => setPending(n), []);

  useEffect(() => {
    api<{ staff: StaffUser | null }>("/api/admin/me").then((r) => setMe(r.ok ? r.data.staff : null));
  }, []);

  if (me === undefined) return <p className="p-6 text-center text-muted">{t.loading}</p>;
  if (me === null) return <div className="p-3"><LoginForm t={t} onLogin={setMe} /></div>;

  async function logout() {
    await api("/api/admin/logout", { method: "POST" });
    setMe(null);
    setTab("pending");
  }

  const tabs: { id: Tab; label: string; Icon: typeof Clock; show: boolean }[] = [
    { id: "pending", label: t.tabPending, Icon: Clock, show: true },
    { id: "komol", label: t.tabKomol, Icon: Megaphone, show: true },
    { id: "stats", label: t.tabStats, Icon: BarChart3, show: true },
    { id: "team", label: t.tabTeam, Icon: Users, show: me.role === "admin" },
    { id: "account", label: t.tabAccount, Icon: UserCog, show: true },
  ];

  return (
    <div className="space-y-3 p-3">
      <Card className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand font-display text-[22px] font-bold text-white">{me.name.slice(0, 1)}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[18px] font-bold">{me.name}</span>
          <span className="block text-[14px] font-semibold text-brand">{me.role === "admin" ? t.roleAdmin : t.roleMod} · {t.title}</span>
        </span>
        <button type="button" onClick={logout} className="flex h-11 items-center gap-1.5 rounded-xl bg-chip px-3 text-[15px] font-bold active:bg-chip-hover">
          <LogOut className="size-5" aria-hidden /> {t.logout}
        </button>
      </Card>

      <Link href={localePath(lang, "/voter-list")} className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-sm active:bg-page">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold-soft text-[#8a6d00]"><Users className="size-5" aria-hidden /></span>
        <span className="min-w-0 flex-1 font-bold">{t.voterListLink}</span>
        <ChevronRight className="size-5 text-muted" aria-hidden />
      </Link>
      <Link href={localePath(lang, "/probashi-list")} className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-sm active:bg-page">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold-soft text-[#8a6d00]"><Globe className="size-5" aria-hidden /></span>
        <span className="min-w-0 flex-1 font-bold">{t.probashiLink}</span>
        <ChevronRight className="size-5 text-muted" aria-hidden />
      </Link>

      <nav className="sticky top-14 z-20 -mx-3 bg-page/95 px-3 py-1 backdrop-blur">
        <div className="flex gap-1 rounded-2xl bg-card p-1 shadow-sm">
          {tabs.filter((x) => x.show).map(({ id, label, Icon }) => (
            <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? "page" : undefined}
              className={clsx("flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[13px] leading-tight font-bold",
                tab === id ? "bg-brand text-white" : "text-muted active:bg-page")}>
              <span className="relative">
                <Icon className="size-5 shrink-0" aria-hidden />
                {id === "pending" && pending > 0 && (
                  <span className="absolute -top-1.5 -right-3 min-w-5 rounded-full bg-flag px-1 text-center text-[11px] leading-5 font-bold text-white" data-testid="pending-count">
                    {lang === "bn" ? toBnDigits(pending) : pending}
                  </span>
                )}
              </span>
              <span className="max-w-full truncate">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      {tab === "team" && me.role === "admin" && <TeamTab t={t} me={me} />}
      {tab === "account" && <AccountTab t={t} />}
      {tab === "komol" && <KomolTab t={t} feed={feed} lang={lang} name={candidate.name} role={candidate.role} />}
      {tab === "stats" && <StatsTab t={t} lang={lang} />}
      {tab === "pending" && <PendingTab t={t} keno={keno} lang={lang} onCount={onCount} />}
    </div>
  );
}
