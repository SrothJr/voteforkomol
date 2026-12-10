"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Check, Pencil, Pin, PinOff, Trash2, X } from "lucide-react";
import clsx from "clsx";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { toBnDigits } from "@/lib/site";
import { PinnedMark, SupporterCard } from "@/features/supporters/supporter-card";
import { imgUrl } from "@/features/komol-posts/types";
import type { StaffRef, StaffSupporterPost, SupporterPage } from "@/features/supporters/types";
import { api } from "./api";
import { Button, Card, ErrorNote, errorText, type AdminT } from "./ui";

type Status = StaffSupporterPost["status"];
const field = "h-11 w-full rounded-xl border border-line bg-page px-3 text-[16px] outline-none focus:border-brand focus:bg-card";

/** Moderation of কেন কমল? posts: approve / reject / fix typos / delete. */
export function PendingTab({ t, keno, lang, onCount }: {
  t: AdminT; keno: Dictionary["keno"]; lang: "bn" | "en"; onCount: (n: number) => void;
}) {
  const [status, setStatus] = useState<Status>("pending");
  const [posts, setPosts] = useState<StaffSupporterPost[] | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const load = useCallback(async (cursor?: number) => {
    const r = await api<SupporterPage<StaffSupporterPost> & { pending: number }>(
      `/api/admin/supporter-posts?status=${status}&limit=10${cursor ? `&cursor=${cursor}` : ""}`);
    if (!r.ok) return setError(errorText(t, r.error));
    setPosts((old) => (cursor && old ? [...old, ...r.data.posts] : r.data.posts));
    setNext(r.data.next);
    onCount(r.data.pending);
  }, [status, t, onCount]);
  useEffect(() => { setPosts(null); load(); }, [load]); // eslint-disable-line react-hooks/set-state-in-effect -- fetch on filter change

  async function act(p: StaffSupporterPost, body: unknown, confirmText?: string, done?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setError("");
    const r = await api(`/api/admin/supporter-posts/${p.id}`, { method: "PATCH", body });
    if (!r.ok) return setError(errorText(t, r.error));
    setEditing(null);
    if (done) { setToast(done); setTimeout(() => setToast(""), 2000); }
    load();
  }
  async function remove(p: StaffSupporterPost) {
    if (!window.confirm(t.confirmDeleteSupporter)) return;
    const r = await api(`/api/admin/supporter-posts/${p.id}`, { method: "DELETE" });
    if (!r.ok) return setError(errorText(t, r.error));
    load();
  }

  const statuses: [Status, string][] = [["pending", t.statusPending], ["approved", t.statusApproved], ["rejected", t.statusRejected]];
  const action = "flex h-12 flex-[2] items-center justify-center gap-1 px-1 text-[15px] font-bold whitespace-nowrap active:bg-page";
  const icon = "flex h-12 flex-1 items-center justify-center active:bg-page";

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-chip p-1">
        {statuses.map(([s, label]) => (
          <button key={s} type="button" onClick={() => setStatus(s)} aria-pressed={status === s}
            className={clsx("h-10 rounded-lg text-[15px] font-bold", status === s ? "bg-card text-ink shadow-sm" : "text-muted")}>{label}</button>
        ))}
      </div>
      {toast && <p role="status" className="rounded-xl bg-brand px-4 py-3 text-center font-bold text-white shadow">{toast}</p>}
      <ErrorNote>{error}</ErrorNote>

      {posts === null ? <p className="p-4 text-center text-muted">{t.loading}</p>
        : posts.length === 0 ? <Card><p className="text-center text-muted">{status === "pending" ? t.noPending : t.emptyList}</p></Card>
        : posts.map((p) => editing === p.id ? (
          <EditForm key={p.id} p={p} t={t} keno={keno} lang={lang} onCancel={() => setEditing(null)}
            onSave={(fields) => act(p, { action: "edit", fields }, undefined, t.savedPost)} />
        ) : (
          <SupporterCard key={p.id} post={p} t={keno} lang={lang} badge={p.pinned ? <PinnedMark t={keno} /> : undefined}
            footer={<>
              <StaffLine t={t} lines={[
                [status === "rejected" ? t.rejectedBy : t.approvedBy, status === "pending" ? undefined : p.reviewer],
                [t.pinnedBy, p.pinned ? p.pinner : undefined],
              ]} />
              {p.photo && status === "pending" && (
                <div className="mx-4 mb-3 flex items-center gap-3 rounded-xl bg-page p-2">
                  <Image src={imgUrl(p.photo.id)} alt="" width={96} height={96} unoptimized className="size-24 rounded-lg object-cover" />
                  <span className="text-[14px] text-muted">{keno.consent}</span>
                </div>
              )}
              <div className="flex divide-x divide-line border-t border-line">
                {status !== "approved" && (
                  <button type="button" className={`${action} text-brand`} onClick={() => act(p, { action: "approve" }, undefined, t.approved)}>
                    <Check className="size-5 shrink-0" aria-hidden /> {t.approve}
                  </button>
                )}
                {status === "approved" && (
                  <button type="button" className={`${action} text-[#8a6d00]`} aria-pressed={!!p.pinned}
                    onClick={() => act(p, { action: p.pinned ? "unpin" : "pin" }, undefined, p.pinned ? t.unpinnedToast : t.pinnedToast)}>
                    {p.pinned ? <PinOff className="size-5 shrink-0" aria-hidden /> : <Pin className="size-5 shrink-0" aria-hidden />} {p.pinned ? t.unpin : t.pin}
                  </button>
                )}
                {status !== "rejected" && (
                  <button type="button" className={`${action} text-[#b3261e]`} onClick={() => act(p, { action: "reject" }, t.confirmReject, t.rejected)}>
                    <X className="size-5 shrink-0" aria-hidden /> {t.reject}
                  </button>
                )}
                <button type="button" className={`${icon} text-ink`} onClick={() => setEditing(p.id)} aria-label={t.edit}>
                  <Pencil className="size-4" aria-hidden />
                </button>
                <button type="button" className={`${icon} text-muted`} onClick={() => remove(p)} aria-label={t.delete}>
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </>} />
        ))}
      {next && <button type="button" onClick={() => load(next)} className="h-12 w-full rounded-xl bg-card font-bold text-brand shadow-sm">{t.loadMore}</button>}
    </div>
  );
}

function EditForm({ p, t, keno, lang, onSave, onCancel }: {
  p: StaffSupporterPost; t: AdminT; keno: Dictionary["keno"]; lang: "bn" | "en";
  onSave: (f: Record<string, unknown>) => void; onCancel: () => void;
}) {
  const [f, setF] = useState({ name: p.name, message: p.message, ward: p.ward ?? "", bari: p.bari ?? "", village: p.village ?? "", profession: p.profession ?? "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <Card title={t.editSupporter} className="ring-2 ring-brand">
      <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); onSave({ ...f, ward: f.ward === "" ? null : Number(f.ward) }); }}>
        <input className={field} value={f.name} onChange={set("name")} required maxLength={60} aria-label={keno.name} />
        <textarea className={`${field} h-auto min-h-32 py-2 leading-relaxed`} value={f.message} onChange={set("message")} required maxLength={1000} aria-label={keno.message} />
        <div className="grid grid-cols-2 gap-2">
          <select className={field} value={f.ward} onChange={set("ward")} aria-label={keno.ward}>
            <option value="">{keno.ward} —</option>
            {Array.from({ length: 9 }, (_, i) => i + 1).map((w) => <option key={w} value={w}>{keno.wardN.replace("{n}", lang === "bn" ? toBnDigits(w) : String(w))}</option>)}
          </select>
          <input className={field} value={f.profession} onChange={set("profession")} maxLength={60} placeholder={keno.profession} aria-label={keno.profession} />
          <input className={field} value={f.bari} onChange={set("bari")} maxLength={60} placeholder={keno.bari} aria-label={keno.bari} />
          <input className={field} value={f.village} onChange={set("village")} maxLength={60} placeholder={keno.village} aria-label={keno.village} />
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button type="button" variant="soft" onClick={onCancel}>{t.cancelEdit}</Button>
          <Button type="submit">{t.saveChanges}</Button>
        </div>
      </form>
    </Card>
  );
}

/**
 * "Published by: name · email" lines — admins only (the server sends reviewer/pinner/author to admins only;
 * `undefined` = not sent or not applicable, `null` = the member no longer exists).
 */
export function StaffLine({ t, lines }: { t: AdminT; lines: [string, StaffRef | null | undefined][] }) {
  const shown = lines.filter(([, who]) => who !== undefined);
  if (!shown.length) return null;
  return (
    <div className="mx-4 mb-2 space-y-0.5 rounded-lg bg-page px-3 py-1.5 text-[13px] leading-snug text-muted">
      {shown.map(([label, who]) => (
        <p key={label} className="break-words">{label.replace("{who}", who ? `${who.name} · ${who.email}` : t.unknownStaff)}</p>
      ))}
    </div>
  );
}
