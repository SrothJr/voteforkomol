"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { EyeOff, Mic } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { formatPostDate, imgUrl, type KomolPost } from "./types";

type T = Dictionary["komolFeed"];

/** One post, Facebook-style: Komol's avatar + name + date, text with "read more", optional photo. */
export function KomolPostCard({ post, t, lang, name, role, hiddenLabel, footer }: {
  post: KomolPost; t: T; lang: "bn" | "en"; name: string; role: string; hiddenLabel?: string; footer?: ReactNode;
}) {
  const long = post.body.length > 320 || post.body.split("\n").length > 7;
  const [open, setOpen] = useState(false);

  return (
    <article className="overflow-hidden rounded-2xl bg-card shadow-sm">
      <header className="flex items-center gap-3 px-4 pt-4">
        <Image src="/img/komol-avatar.webp" alt="" width={44} height={44} className="size-11 rounded-full ring-2 ring-brand/20" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] leading-tight font-bold">{name}</p>
          <p className="text-[13.5px] leading-snug text-muted">
            {role} · <time dateTime={new Date(post.createdAt * 1000).toISOString()}>{formatPostDate(post.createdAt, lang)}</time>
          </p>
        </div>
        {post.kind === "speech" && (
          <span className="flex items-center gap-1 rounded-full bg-gold-soft px-2.5 py-1 text-[13px] font-bold text-[#8a6d00]">
            <Mic className="size-3.5" aria-hidden /> {t.speech}
          </span>
        )}
        {!post.published && hiddenLabel && (
          <span className="flex items-center gap-1 rounded-full bg-chip px-2.5 py-1 text-[13px] font-bold text-muted">
            <EyeOff className="size-3.5" aria-hidden /> {hiddenLabel}
          </span>
        )}
      </header>
      <div className="px-4 pt-2 pb-3">
        <p className={`text-[17px] leading-relaxed break-words whitespace-pre-line ${long && !open ? "line-clamp-6" : ""}`}>{post.body}</p>
        {long && (
          <button type="button" onClick={() => setOpen(!open)} className="mt-1 font-bold text-brand">
            {open ? t.showLess : t.readMore}
          </button>
        )}
      </div>
      {post.photo && (
        <Image src={imgUrl(post.photo.id)} alt="" width={post.photo.width} height={post.photo.height} loading="lazy"
          className="h-auto max-h-[75vh] w-full bg-page object-contain" />
      )}
      {footer}
    </article>
  );
}
