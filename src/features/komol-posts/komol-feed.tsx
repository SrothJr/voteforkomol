"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, Megaphone } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { HeartButton } from "@/features/hearts/heart-button";
import { CardShare } from "@/features/photocard/card-share";
import { KomolPostCard } from "./komol-post-card";
import { formatPostDate, imgUrl, type KomolPage, type KomolPost } from "./types";

const PAGE = 5; // few posts per request: fewer photos to load and fewer worker requests on the free plan

/** Home-page feed of Komol's published messages. Renders nothing until there is at least one post. */
export function KomolFeed({ t, hearts, card, lang, name, role }: {
  t: Dictionary["komolFeed"]; hearts: Dictionary["hearts"]; card: Dictionary["photocard"]; lang: "bn" | "en"; name: string; role: string;
}) {
  const [posts, setPosts] = useState<KomolPost[] | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("loading");

  const load = useCallback(async (cursor?: number) => {
    setState("loading");
    try {
      const res = await fetch(`/api/komol-posts?limit=${PAGE}${cursor ? `&cursor=${cursor}` : ""}`);
      if (!res.ok) throw new Error(String(res.status));
      const page = (await res.json()) as KomolPage;
      setPosts((old) => (cursor && old ? [...old, ...page.posts] : page.posts));
      setNext(page.next);
      setState("idle");
    } catch {
      setState("error");
    }
  }, []);
  useEffect(() => { load(); }, [load]); // eslint-disable-line react-hooks/set-state-in-effect -- initial fetch

  if (posts === null && state !== "error") return null; // first load: no placeholder (often there are no posts yet)
  if (posts?.length === 0) return null;

  return (
    <section className="mx-3 space-y-3" aria-labelledby="komol-feed-title">
      <div className="flex items-center gap-2 px-1 pt-1">
        <span className="flex size-9 items-center justify-center rounded-full bg-brand text-white"><Megaphone className="size-5" aria-hidden /></span>
        <div>
          <h2 id="komol-feed-title" className="font-display text-[21px] leading-tight font-extrabold">{t.title}</h2>
          <p className="text-[14px] leading-snug text-muted">{t.subtitle}</p>
        </div>
      </div>
      {posts?.map((p) => (
        <KomolPostCard key={p.id} post={p} t={t} lang={lang} name={name} role={role}
          footer={<div className={p.photo ? "pt-3" : undefined}>
            <HeartButton t={hearts} lang={lang} kind="komol" id={p.id} hearts={p.hearts} />
            <CardShare t={card} lang={lang} candidate={{ name, role }} postId={p.id} source={{
              kind: "komol", text: p.body, speech: p.kind === "speech", date: formatPostDate(p.createdAt, lang), photo: p.photo ? imgUrl(p.photo.id) : null,
            }} />
          </div>} />
      ))}
      {state === "error" && (
        <div className="rounded-2xl bg-card p-4 text-center shadow-sm">
          <p className="text-muted">{t.error}</p>
          <button type="button" onClick={() => load(posts?.length ? next ?? undefined : undefined)}
            className="mt-2 h-11 rounded-xl bg-chip px-4 font-bold active:bg-chip-hover">{t.retry}</button>
        </div>
      )}
      {next && state !== "error" && (
        <button type="button" disabled={state === "loading"} onClick={() => load(next)}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-card font-bold text-brand shadow-sm active:bg-page disabled:opacity-60">
          {state === "loading" ? t.loading : t.loadMore} <ChevronDown className="size-5" aria-hidden />
        </button>
      )}
    </section>
  );
}
