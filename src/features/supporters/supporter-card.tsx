"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { MapPin, Pin } from "lucide-react";
import { toBnDigits } from "@/lib/site";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { formatPostDate, imgUrl } from "@/features/komol-posts/types";
import type { SupporterPost } from "./types";

type T = Dictionary["keno"];

/** "৩ নং ওয়ার্ড · মিয়া বাড়ি · রাজগঞ্জ" */
export function placeLine(p: Pick<SupporterPost, "ward" | "bari" | "village">, t: T, lang: "bn" | "en") {
  const ward = p.ward ? t.wardN.replace("{n}", lang === "bn" ? toBnDigits(p.ward) : String(p.ward)) : null;
  return [ward, p.bari, p.village].filter(Boolean).join(" · ");
}

export function Avatar({ name, src, size = 44 }: { name: string; src: string | null; size?: number }) {
  return src ? (
    <Image src={src} alt="" width={size} height={size} unoptimized className="shrink-0 rounded-full bg-page object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-display font-bold text-brand"
      style={{ width: size, height: size, fontSize: size * 0.45 }} aria-hidden>{name.trim().slice(0, 1) || "?"}</span>
  );
}

/** A supporter's post on the কেন কমল? wall (Facebook-style). */
export function SupporterCard({ post, t, lang, badge, footer, avatarSrc }: {
  post: Omit<SupporterPost, "hearts">; t: T; lang: "bn" | "en"; badge?: ReactNode; footer?: ReactNode;
  /** override (e.g. the photo saved on this phone for the sender's own pending posts) */ avatarSrc?: string | null;
}) {
  const long = post.message.length > 320 || post.message.split("\n").length > 7;
  const [open, setOpen] = useState(false);
  const place = placeLine(post, t, lang);
  return (
    <article className="overflow-hidden rounded-2xl bg-card shadow-sm">
      <header className="flex items-start gap-3 px-4 pt-4">
        <Avatar name={post.name} src={avatarSrc ?? (post.photo ? imgUrl(post.photo.id) : null)} />
        <div className="min-w-0 flex-1">
          <p className="text-[16px] leading-tight font-bold break-words">{post.name}</p>
          <p className="text-[13.5px] leading-snug text-muted">
            {[post.profession, formatPostDate(post.createdAt, lang)].filter(Boolean).join(" · ")}
          </p>
          {place && <p className="mt-0.5 flex items-center gap-1 text-[13.5px] leading-snug text-muted"><MapPin className="size-3.5 shrink-0" aria-hidden /> {place}</p>}
        </div>
        {badge}
      </header>
      <div className="px-4 pt-2 pb-4">
        <p className={`text-[17px] leading-relaxed break-words whitespace-pre-line ${long && !open ? "line-clamp-6" : ""}`}>{post.message}</p>
        {long && <button type="button" onClick={() => setOpen(!open)} className="mt-1 font-bold text-brand">{open ? t.showLess : t.readMore}</button>}
      </div>
      {footer}
    </article>
  );
}

/** Small "pinned" marker so readers know why a post sits above newer ones. */
export function PinnedMark({ t }: { t: Pick<T, "pinned" | "pinnedHint"> }) {
  return (
    <span title={t.pinnedHint} className="flex shrink-0 items-center gap-1 pt-0.5 text-[12.5px] font-semibold text-muted">
      <Pin className="size-3.5 rotate-45 text-[#c79a00]" fill="currentColor" aria-hidden />
      {t.pinned}<span className="sr-only"> — {t.pinnedHint}</span>
    </span>
  );
}
