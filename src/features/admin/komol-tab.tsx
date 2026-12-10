"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { KomolPostCard } from "@/features/komol-posts/komol-post-card";
import type { KomolPage, KomolPost } from "@/features/komol-posts/types";
import { api } from "./api";
import { KomolComposer } from "./komol-composer";
import { Card, ErrorNote, errorText, type AdminT } from "./ui";
import { StaffLine } from "./pending-tab";

/** Staff: write Komol's messages and manage all of them (hidden ones included). */
export function KomolTab({ t, feed, lang, name, role }: {
  t: AdminT; feed: Dictionary["komolFeed"]; lang: "bn" | "en"; name: string; role: string;
}) {
  const [posts, setPosts] = useState<KomolPost[] | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [editing, setEditing] = useState<KomolPost | null>(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async (cursor?: number) => {
    const r = await api<KomolPage>(`/api/admin/komol-posts?limit=10${cursor ? `&cursor=${cursor}` : ""}`);
    if (!r.ok) return setError(errorText(t, r.error));
    setPosts((old) => (cursor && old ? [...old, ...r.data.posts] : r.data.posts));
    setNext(r.data.next);
  }, [t]);
  useEffect(() => { load(); }, [load]); // eslint-disable-line react-hooks/set-state-in-effect -- initial fetch

  function done(msg: string) {
    setEditing(null); setToast(msg); load();
    setTimeout(() => setToast(""), 2500);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggle(p: KomolPost) {
    const f = new FormData();
    f.set("body", p.body); f.set("kind", p.kind); f.set("published", p.published ? "0" : "1");
    const r = await api(`/api/admin/komol-posts/${p.id}`, { method: "PATCH", body: f });
    if (!r.ok) return setError(errorText(t, r.error));
    load();
  }

  async function remove(p: KomolPost) {
    if (!window.confirm(t.confirmDelete)) return;
    const r = await api(`/api/admin/komol-posts/${p.id}`, { method: "DELETE" });
    if (!r.ok) return setError(errorText(t, r.error));
    load();
  }

  const labels = { message: feed.message, speech: feed.speech };
  const action = "flex h-11 flex-1 items-center justify-center gap-1.5 text-[14px] font-bold active:bg-page";

  return (
    <div className="space-y-3">
      {toast && <p role="status" className="rounded-xl bg-brand px-4 py-3 text-center font-bold text-white shadow">{toast}</p>}
      {editing
        ? <KomolComposer key={editing.id} t={t} labels={labels} editing={editing} onDone={done} onCancel={() => setEditing(null)} />
        : <KomolComposer key="new" t={t} labels={labels} onDone={done} />}
      <ErrorNote>{error}</ErrorNote>

      <h2 className="px-1 pt-2 text-[18px] font-bold">{t.allPosts}</h2>
      {posts === null ? <p className="text-center text-muted">{t.loading}</p>
        : posts.length === 0 ? <Card><p className="text-center text-muted">{t.noPosts}</p></Card>
        : posts.map((p) => (
          <KomolPostCard key={p.id} post={p} t={feed} lang={lang} name={name} role={role} hiddenLabel={t.hidden}
            footer={<>
              <StaffLine t={t} lines={[[t.writtenBy, p.author]]} />
              <div className="flex divide-x divide-line border-t border-line">
                <button type="button" className={`${action} text-ink`} onClick={() => { setEditing(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                  <Pencil className="size-4" aria-hidden /> {t.edit}
                </button>
                <button type="button" className={`${action} text-ink`} onClick={() => toggle(p)}>
                  {p.published ? <><EyeOff className="size-4" aria-hidden /> {t.hide}</> : <><Eye className="size-4" aria-hidden /> {t.unhide}</>}
                </button>
                <button type="button" className={`${action} text-[#b3261e]`} onClick={() => remove(p)}>
                  <Trash2 className="size-4" aria-hidden /> {t.delete}
                </button>
              </div>
            </>} />
        ))}
      {next && (
        <button type="button" onClick={() => load(next)} className="h-12 w-full rounded-xl bg-card font-bold text-brand shadow-sm">{t.loadMore}</button>
      )}
    </div>
  );
}
