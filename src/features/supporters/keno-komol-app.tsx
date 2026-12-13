"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ChevronDown, Clock, XCircle } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { CardShare } from "@/features/photocard/card-share";
import { HeartButton } from "@/features/hearts/heart-button";
import { Avatar, PinnedMark, SupporterCard, placeLine } from "./supporter-card";
import { SupporterForm } from "./supporter-form";
import { loadMyPosts, loadProfile, updateMyStatuses, type MyPost, type SavedProfile } from "./profile";
import type { SupporterPage, SupporterPost } from "./types";
import { imgUrl } from "@/features/komol-posts/types";

type T = Dictionary["keno"];
type CropT = Pick<Dictionary["poster"], "cropTitle" | "cropHint" | "cancel" | "smaller" | "bigger" | "rotate" | "cropDone">;

/** কেন কমল? page body: "what's on your mind" prompt → form, the sender's own pending posts, the approved wall. */
export function KenoKomolApp({ t, hearts, crop, lang, card, candidate }: {
  t: T; hearts: Dictionary["hearts"]; crop: CropT; lang: "bn" | "en"; card: Dictionary["photocard"]; candidate: { name: string; role: string };
}) {
  const [profile, setProfile] = useState<SavedProfile | null>(null);
  const [mine, setMine] = useState<MyPost[]>([]);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [wall, setWall] = useState<SupporterPost[] | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [wallState, setWallState] = useState<"idle" | "loading" | "error">("loading");

  // This phone's saved details and posts (localStorage) — read after mount to avoid hydration mismatches.
  useEffect(() => {
    setProfile(loadProfile()); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage is client-only
    const posts = loadMyPosts();
    setMine(posts);
    const waiting = posts.filter((p) => p.status === "pending").map((p) => p.id);
    if (waiting.length) {
      fetch(`/api/supporter-posts/status?ids=${waiting.join(",")}`, { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<{ statuses: { id: number; status: MyPost["status"] }[] }>) : null))
        .then((d) => { if (d) setMine(updateMyStatuses(d.statuses)); })
        .catch(() => {});
    }
  }, []);

  const loadWall = useCallback(async (cursor?: number) => {
    setWallState("loading");
    try {
      const res = await fetch(`/api/supporter-posts?limit=10${cursor ? `&cursor=${cursor}` : ""}`);
      if (!res.ok) throw new Error();
      const page = (await res.json()) as SupporterPage;
      setWall((old) => (cursor && old ? [...old, ...page.posts] : page.posts));
      setNext(page.next);
      setWallState("idle");
    } catch { setWallState("error"); }
  }, []);
  useEffect(() => { loadWall(); }, [loadWall]); // eslint-disable-line react-hooks/set-state-in-effect -- initial fetch

  function sent(p: MyPost) {
    setMine((m) => [p, ...m.filter((x) => x.id !== p.id)]);
    setOpen(false);
    setToast(t.sent);
    setTimeout(() => setToast(""), 5000);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const visibleMine = mine.filter((p) => p.status !== "approved"); // approved ones are on the wall below
  const badge = (s: MyPost["status"]) => s === "pending"
    ? <span className="flex shrink-0 items-center gap-1 rounded-full bg-gold-soft px-2.5 py-1 text-[13px] font-bold text-[#8a6d00]"><Clock className="size-3.5" aria-hidden /> {t.statusPending}</span>
    : s === "rejected"
      ? <span className="flex shrink-0 items-center gap-1 rounded-full bg-chip px-2.5 py-1 text-[13px] font-bold text-muted"><XCircle className="size-3.5" aria-hidden /> {t.statusRejected}</span>
      : <span className="flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-[13px] font-bold text-brand"><CheckCircle2 className="size-3.5" aria-hidden /> {t.statusApproved}</span>;

  return (
    <div className="space-y-3 px-3 pb-2">
      {toast && <p role="status" className="flex items-center gap-2 rounded-xl bg-brand px-4 py-3 font-bold text-white shadow"><CheckCircle2 className="size-5 shrink-0" aria-hidden /> {toast}</p>}

      {open ? (
        <SupporterForm t={t} crop={crop} lang={lang} profile={profile} onProfile={setProfile} onSent={sent} onCancel={() => setOpen(false)} />
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left shadow-sm active:bg-page">
          <Avatar name={profile?.name ?? "?"} src={profile?.photo ?? null} size={44} />
          <span className="flex h-11 flex-1 items-center rounded-full bg-page px-4 text-[16px] text-muted">{t.prompt}</span>
        </button>
      )}

      {visibleMine.length > 0 && (
        <section className="space-y-3" aria-label={t.myPosts}>
          <h2 className="px-1 pt-1 text-[17px] font-bold">{t.myPosts}</h2>
          {visibleMine.map((p) => (
            <SupporterCard key={p.id} t={t} lang={lang} badge={badge(p.status)}
              post={{ ...p, photo: null }} avatarSrc={profile?.name === p.name ? profile.photo : null} />
          ))}
        </section>
      )}

      <section className="space-y-3" aria-labelledby="wall-title">
        <h2 id="wall-title" className="px-1 pt-2 font-display text-[21px] font-extrabold">{t.wallTitle}</h2>
        {wall?.length === 0 && <p className="rounded-2xl bg-card p-5 text-center text-muted shadow-sm">{t.empty}</p>}
        {wall?.map((p) => (
          <SupporterCard key={p.id} post={p} t={t} lang={lang} badge={p.pinned ? <PinnedMark t={t} /> : undefined}
            footer={<><HeartButton t={hearts} lang={lang} kind="supporter" id={p.id} hearts={p.hearts} /><CardShare t={card} lang={lang} candidate={candidate} postId={p.id} source={{
              kind: "supporter", text: p.message, name: p.name, photo: p.photo ? imgUrl(p.photo.id) : null,
              meta: [placeLine(p, t, lang), p.profession].filter(Boolean).join(" · "),
            }} /></>} />
        ))}
        {wallState === "loading" && !wall && <p className="p-4 text-center text-muted">{t.loading}</p>}
        {wallState === "error" && (
          <div className="rounded-2xl bg-card p-4 text-center shadow-sm">
            <p className="text-muted">{t.loadError}</p>
            <button type="button" onClick={() => loadWall(wall?.length ? next ?? undefined : undefined)} className="mt-2 h-11 rounded-xl bg-chip px-4 font-bold">{t.retry}</button>
          </div>
        )}
        {next && wallState !== "error" && (
          <button type="button" disabled={wallState === "loading"} onClick={() => loadWall(next)}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-card font-bold text-brand shadow-sm disabled:opacity-60">
            {wallState === "loading" ? t.loading : t.loadMore} <ChevronDown className="size-5" aria-hidden />
          </button>
        )}
      </section>
    </div>
  );
}

