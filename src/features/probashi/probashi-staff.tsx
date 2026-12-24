"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ChevronDown, Download, ExternalLink, Images, Trash2 } from "lucide-react";
import clsx from "clsx";
import Link from "@/components/link";
import { useShareUi } from "@/components/share-image-ui";
import { api, type StaffUser } from "@/features/admin/api";
import { LoginForm } from "@/features/admin/login-form";
import { Button, Card, ErrorNote, type AdminT } from "@/features/admin/ui";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { localePath } from "@/i18n/config";
import { canvasToBlob, inAppBrowser, saveBlob } from "@/lib/share-image";
import { formatNumber } from "@/lib/site";
import { PER_PICTURE, drawListPicture } from "./list-picture";
import { SignatureCard } from "./signature-card";
import type { Signature, SignaturePage, SignatureStatus } from "./types";

type T = Dictionary["probashi"];
type StaffPage = SignaturePage & { pending: number; approved: number };
type Picture = { url: string; blob: Blob; name: string };

const fetchPage = (status: SignatureStatus, cursor?: number | null) =>
  api<StaffPage>(`/api/admin/probashi?status=${status}${cursor ? `&cursor=${cursor}` : ""}`);

/** /probashi-list: staff check new signatures and turn the published list into pictures for social media. */
export function ProbashiStaff({ t, admin, lang }: { t: T; admin: AdminT; lang: "bn" | "en" }) {
  const [me, setMe] = useState<StaffUser | null | undefined>(undefined); // undefined = checking
  useEffect(() => {
    api<{ staff: StaffUser | null }>("/api/admin/me").then((r) => setMe(r.ok ? r.data.staff : null));
  }, []);
  if (me === undefined) return <p className="p-6 text-center text-muted">{t.loading}</p>;
  if (me === null) return <div className="p-3"><LoginForm t={admin} onLogin={setMe} /></div>;
  return <Panel t={t} lang={lang} />;
}

function Panel({ t, lang }: { t: T; lang: "bn" | "en" }) {
  const s = t.staff;
  const [status, setStatus] = useState<SignatureStatus>("pending");
  const [list, setList] = useState<StaffPage | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");
  const n = (v: number) => formatNumber(v, lang);

  const load = useCallback(async (which: SignatureStatus, cursor?: number) => {
    setError("");
    const r = await fetchPage(which, cursor);
    if (!r.ok) return setError(t.loadError);
    setList((old) => (cursor && old ? { ...r.data, items: [...old.items, ...r.data.items] } : r.data));
  }, [t.loadError]);
  useEffect(() => { load(status); }, [load, status]); // eslint-disable-line react-hooks/set-state-in-effect -- fetch on tab change

  async function act(item: Signature, method: "PATCH" | "DELETE") {
    if (method === "DELETE" && !window.confirm(s.confirmRemove.replace("{name}", item.name))) return;
    setBusy(item.id); setError("");
    const r = await api(`/api/admin/probashi/${item.id}`, { method });
    setBusy(null);
    if (!r.ok) return setError(s.failed);
    setList((l) => l && {
      ...l, items: l.items.filter((x) => x.id !== item.id),
      pending: l.pending - (status === "pending" ? 1 : 0),
      approved: l.approved + (method === "PATCH" ? 1 : status === "approved" ? -1 : 0),
    });
  }

  return (
    <div className="space-y-3 p-3">
      <div className="flex items-center justify-between gap-3 px-1">
        <h1 className="font-display text-[23px] leading-tight font-extrabold">{s.title}</h1>
        <Link href={localePath(lang, "/probashi-form")} className="flex shrink-0 items-center gap-1 font-semibold text-brand"><ExternalLink className="size-4" aria-hidden /> {s.openForm}</Link>
      </div>
      <div className="flex gap-1 rounded-2xl bg-card p-1 shadow-sm">
        {(["pending", "approved"] as const).map((x) => (
          <button key={x} type="button" onClick={() => { if (x !== status) { setList(null); setStatus(x); } }} aria-pressed={status === x}
            className={clsx("h-12 flex-1 rounded-xl font-bold", status === x ? "bg-brand text-white" : "text-muted active:bg-page")}>
            {s[x]}{list && ` (${n(list[x])})`}
          </button>
        ))}
      </div>
      <ErrorNote>{error}</ErrorNote>
      {status === "approved" && !!list?.approved && <PictureMaker t={t} lang={lang} />}
      {!list && !error && <p className="p-4 text-center text-muted">{t.loading}</p>}
      {list?.items.length === 0 && !list.next && <Card className="text-center text-muted">{status === "pending" ? s.emptyPending : s.emptyApproved}</Card>}
      {list?.items.map((x) => (
        <SignatureCard key={x.id} s={x} wardN={t.wardN} lang={lang}>
          <div className="mt-3 flex gap-2 border-t border-line pt-3">
            {status === "pending" && <Button className="flex-1" disabled={busy === x.id} onClick={() => act(x, "PATCH")}><Check className="size-5" aria-hidden /> {s.approve}</Button>}
            <Button variant="danger" className={status === "approved" ? "ml-auto" : ""} disabled={busy === x.id} onClick={() => act(x, "DELETE")}><Trash2 className="size-5" aria-hidden /> {s.remove}</Button>
          </div>
        </SignatureCard>
      ))}
      {list?.next && <Button variant="soft" className="w-full" onClick={() => load(status, list.next!)}>{t.loadMore} <ChevronDown className="size-5" aria-hidden /></Button>}
    </div>
  );
}

/** The whole published list as 1080×1350 pictures, oldest first (so earlier pictures stay the same as the list grows). */
function PictureMaker({ t, lang }: { t: T; lang: "bn" | "en" }) {
  const s = t.staff;
  const [progress, setProgress] = useState<{ n: number; total: number } | null>(null);
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [error, setError] = useState("");
  const { ui, toast, overlay } = useShareUi({ longPress: s.longPress, ready: s.title });
  const n = (v: number) => formatNumber(v, lang);
  useEffect(() => () => pictures.forEach((p) => URL.revokeObjectURL(p.url)), [pictures]);

  async function make() {
    setError(""); setPictures([]); setProgress({ n: 0, total: 0 });
    try {
      const all: Signature[] = [];
      for (let cursor: number | null | undefined; cursor !== null;) {
        const r = await fetchPage("approved", cursor);
        if (!r.ok) throw new Error(r.error);
        all.push(...r.data.items);
        cursor = r.data.next;
      }
      all.reverse();
      const total = Math.ceil(all.length / PER_PICTURE);
      const made: Picture[] = [];
      for (let i = 0; i < total; i++) {
        setProgress({ n: i + 1, total });
        const blob = await canvasToBlob(await drawListPicture(all.slice(i * PER_PICTURE, (i + 1) * PER_PICTURE)));
        made.push({ blob, url: URL.createObjectURL(blob), name: `probashi-komol-${String(i + 1).padStart(2, "0")}.jpg` });
      }
      setPictures(made);
    } catch { setError(s.failed); }
    setProgress(null);
  }

  async function saveAll() {
    for (const p of pictures) {
      saveBlob(p.blob, p.name, ui);
      await new Promise((done) => setTimeout(done, 400)); // browsers drop downloads started at the same moment
    }
    toast(s.saved);
  }

  return (
    <Card>
      <Button className="w-full" disabled={!!progress} onClick={make}>
        <Images className="size-5" aria-hidden /> {progress ? s.making.replace("{n}", n(progress.n)).replace("{total}", n(progress.total)) : s.makePictures}
      </Button>
      <p className="mt-2 text-center text-[14px] leading-snug text-muted">{s.picturesHint}</p>
      <ErrorNote>{error}</ErrorNote>
      {pictures.length > 0 && (
        <div className="mt-3 space-y-3">
          {pictures.length > 1 && !inAppBrowser() && <Button variant="soft" className="w-full" onClick={saveAll}><Download className="size-5" aria-hidden /> {s.saveAll.replace("{n}", n(pictures.length))}</Button>}
          <div className="grid grid-cols-2 gap-3">
            {pictures.map((p, i) => (
              <figure key={p.url}>
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview (blob URL) */}
                <img src={p.url} alt={s.picture.replace("{n}", n(i + 1))} className="aspect-4/5 w-full rounded-xl bg-page object-contain ring-1 ring-line" data-testid="list-picture" />
                <Button variant="soft" className="mt-1.5 w-full" onClick={() => { if (saveBlob(p.blob, p.name, ui)) toast(s.saved); }}><Download className="size-4" aria-hidden /> {s.save}</Button>
              </figure>
            ))}
          </div>
        </div>
      )}
      {overlay}
    </Card>
  );
}
