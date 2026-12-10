"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Mic, MessageSquareText, X } from "lucide-react";
import clsx from "clsx";
import { resizeImage, uploadLimits } from "@/lib/resize-image";
import { imgUrl, type KomolPost } from "@/features/komol-posts/types";
import { api } from "./api";
import { Button, Card, ErrorNote, errorText, type AdminT } from "./ui";

/** Write or edit one of Komol's posts: text, type (message/speech), one optional photo, publish now or keep hidden. */
export function KomolComposer({ t, labels, editing, onDone, onCancel }: {
  t: AdminT; labels: { message: string; speech: string };
  editing?: KomolPost; onDone: (msg: string) => void; onCancel?: () => void;
}) {
  const [body, setBody] = useState(editing?.body ?? "");
  const [kind, setKind] = useState<KomolPost["kind"]>(editing?.kind ?? "message");
  const [published, setPublished] = useState(editing?.published ?? true);
  const [photo, setPhoto] = useState<Blob | null>(null); // new photo, already shrunk
  const [removePhoto, setRemovePhoto] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState<"" | "photo" | "save">("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const existing = editing?.photo && !removePhoto && !photo ? imgUrl(editing.photo.id) : null;
  const shown = preview ?? existing;

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("photo"); setError("");
    try {
      const blob = await resizeImage(file, uploadLimits.post.maxSide, uploadLimits.post.maxBytes);
      setPhoto(blob); setRemovePhoto(false); setPreview(URL.createObjectURL(blob));
    } catch (err) {
      setError(errorText(t, err instanceof Error ? err.message : "not_image"));
    }
    setBusy("");
  }

  function clearPhoto() {
    setPhoto(null); setPreview(null); setRemovePhoto(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    const f = new FormData();
    f.set("body", body.trim()); f.set("kind", kind); f.set("published", published ? "1" : "0");
    if (photo) f.set("photo", photo, photo.type === "image/webp" ? "photo.webp" : "photo.jpg");
    if (removePhoto) f.set("removePhoto", "1");
    setBusy("save"); setError("");
    const r = await api(editing ? `/api/admin/komol-posts/${editing.id}` : "/api/admin/komol-posts", { method: editing ? "PATCH" : "POST", body: f });
    setBusy("");
    if (!r.ok) return setError(errorText(t, r.error));
    if (!editing) { setBody(""); setKind("message"); setPublished(true); setPhoto(null); setPreview(null); }
    onDone(editing ? t.savedPost : t.posted);
  }

  return (
    <Card title={editing ? t.komolEdit : t.komolNew} className={editing ? "ring-2 ring-brand" : undefined}>
      <form onSubmit={save} className="space-y-3">
        <label className="block">
          <span className="sr-only">{t.bodyLabel}</span>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} required maxLength={5000} rows={6}
            placeholder={t.bodyPlaceholder}
            className="w-full resize-y rounded-xl border border-line bg-page p-3 text-[17px] leading-relaxed outline-none focus:border-brand focus:bg-card" />
        </label>

        <fieldset>
          <legend className="mb-1 text-[15px] font-semibold text-muted">{t.kindLabel}</legend>
          <div className="grid grid-cols-2 gap-2">
            {([["message", labels.message, MessageSquareText], ["speech", labels.speech, Mic]] as const).map(([k, label, Icon]) => (
              <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k}
                className={clsx("flex h-11 items-center justify-center gap-2 rounded-xl border font-bold",
                  kind === k ? "border-brand bg-brand-soft text-brand" : "border-line bg-page text-muted")}>
                <Icon className="size-5" aria-hidden /> {label}
              </button>
            ))}
          </div>
        </fieldset>

        {shown ? (
          <div className="relative overflow-hidden rounded-xl bg-page">
            {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
            <img src={shown} alt="" className="max-h-72 w-full object-contain" />
            <div className="absolute inset-x-2 bottom-2 flex gap-2">
              <Button type="button" variant="soft" className="h-10 flex-1 bg-card/95 text-[14px]" onClick={() => fileRef.current?.click()}>
                <ImagePlus className="size-4" aria-hidden /> {t.changePhoto}
              </Button>
              <Button type="button" variant="danger" className="h-10 flex-1 text-[14px]" onClick={clearPhoto}>
                <X className="size-4" aria-hidden /> {t.removePhoto}
              </Button>
            </div>
          </div>
        ) : (
          <Button type="button" variant="soft" className="w-full" disabled={busy === "photo"} onClick={() => fileRef.current?.click()}>
            <ImagePlus className="size-5" aria-hidden /> {busy === "photo" ? t.preparingPhoto : t.addPhoto}
          </Button>
        )}
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} data-testid="komol-photo" />

        <label className="flex items-center gap-3 rounded-xl bg-page px-3 py-3 font-semibold">
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="size-5 accent-[var(--color-brand)]" />
          {t.publishNow}
        </label>

        <ErrorNote>{error}</ErrorNote>
        <div className={clsx("grid gap-2", editing ? "grid-cols-2" : "grid-cols-1")}>
          {editing && <Button type="button" variant="soft" onClick={onCancel}>{t.cancelEdit}</Button>}
          <Button type="submit" disabled={!!busy || !body.trim()}>{editing ? t.saveChanges : t.publish}</Button>
        </div>
      </form>
    </Card>
  );
}
