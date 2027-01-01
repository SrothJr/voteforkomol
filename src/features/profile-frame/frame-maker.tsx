"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Check, CircleCheck, Download, Hand, Loader2, RotateCcw, ShieldCheck } from "lucide-react";
import clsx from "clsx";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toBnDigits } from "@/lib/site";
import { loadImage } from "@/lib/load-image";
import { track } from "@/features/stats/track";
import { canvasToBlob, inAppBrowser, nextFileName, saveBlob } from "@/lib/share-image";
import { FacebookIcon } from "@/components/brand-icons";
import { ShareSheet } from "@/components/share-sheet";
import { useShareUi } from "@/components/share-image-ui";
import { installGuide } from "@/features/install/install-prompt";
import { MovePad } from "@/features/poster/move-pad";
import { loadSource } from "@/features/poster/vision";
import { loadSymbolArt } from "@/features/symbol/canvas";
import { DiscOverlay } from "@/features/symbol/symbol-ui";
import { clampView, defaultFrame, drawFrame, frameAsset, frameRows, holeOf, makeBackdrop, SIZE, startView, symbolSpots, type FrameId, type View } from "./frames";

const images = new Map<string, Promise<HTMLImageElement>>();
function cachedImage(src: string) {
  let p = images.get(src);
  if (!p) {
    p = loadImage(src);
    p.catch(() => images.delete(src)); // allow retry after a network failure
    images.set(src, p);
  }
  return p;
}

/** Websites can't change a Facebook profile picture, so we save it and open the person's profile. */
function openFacebookProfile() {
  const web = "https://www.facebook.com/me";
  // Android: open the app itself on the own profile; without the app Chrome goes to the fallback address.
  if (installGuide(false) === "android") {
    window.location.href = `intent://profile#Intent;scheme=fb;package=com.facebook.katana;S.browser_fallback_url=${encodeURIComponent(web)};end`;
  } else window.open(web, "_blank", "noopener");
}

type Photo = { src: HTMLCanvasElement; backdrop: HTMLCanvasElement };

export function FrameMaker({ t, p, lang }: { t: Dictionary["frame"]; p: Dictionary["poster"]; lang: "bn" | "en" }) {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [view, setView] = useState<View>({ zoom: 1, dx: 0, dy: 0 });
  const [frame, setFrame] = useState<FrameId>(defaultFrame);
  const [busy, setBusy] = useState(false);
  /** Finished picture in the "put it on Facebook" sheet. hold = it must be saved with a long press. */
  const [result, setResult] = useState<{ url: string; hold: boolean; inApp: boolean } | null>(null);
  const { ui, toast, overlay } = useShareUi({ longPress: p.longPress, ready: t.ready });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([cachedImage(frameAsset(frame)), cachedImage("/img/silhouette.svg"), loadSymbolArt()]).then(([img, sil, art]) => {
      if (!cancelled && canvasRef.current) drawFrame(canvasRef.current, img, photo && { ...photo, view, hole: holeOf(frame) }, sil, { art, id: frame });
    }).catch((err) => { console.error(err); });
    return () => { cancelled = true; };
  }, [frame, photo, view]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      const src = await loadSource(file, 2400);
      setPhoto({ src, backdrop: makeBackdrop(src) });
      setView(startView(src, holeOf(frame)));
    } catch (err) {
      console.error(err);
      alert(p.error);
    } finally {
      setBusy(false);
    }
  }

  const change = (fn: (v: View) => View) => { if (photo) setView((v) => clampView(photo.src, fn(v), holeOf(frame))); };
  /** Set 1 shows the photo in a smaller hole: keep the same part of the face in view when switching sets. */
  function pickFrame(id: FrameId) {
    if (photo && holeOf(id) !== holeOf(frame)) {
      const k = holeOf(id) / holeOf(frame);
      setView((v) => clampView(photo.src, { ...v, dx: v.dx * k, dy: v.dy * k }, holeOf(id)));
    }
    setFrame(id);
  }

  // --- drag & pinch on the preview ---
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);
  const fingers = () => { const [a, b] = [...pointers.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!photo) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) pinch.current = { dist: fingers(), zoom: view.zoom };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const zoom = pinch.current.zoom * (fingers() / pinch.current.dist);
      change((v) => ({ ...v, zoom }));
    } else if (pointers.current.size === 1) {
      const k = SIZE / e.currentTarget.getBoundingClientRect().width;
      const dx = (e.clientX - prev.x) * k, dy = (e.clientY - prev.y) * k;
      change((v) => ({ ...v, dx: v.dx + dx, dy: v.dy + dy }));
    }
  };
  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  // iPhones put downloads in "Files", where Facebook's photo picker doesn't look; a long press saves to Photos.
  const mustHold = () => inAppBrowser() || ["ios", "iosInApp"].includes(installGuide(false));
  const fileName = () => nextFileName("komol-profile", "frameCount");

  async function download() {
    track("frame_save");
    const blob = await canvasToBlob(canvasRef.current!);
    if (mustHold()) ui.manual(URL.createObjectURL(blob));
    else if (saveBlob(blob, fileName(), ui)) toast(t.saved);
  }

  async function toFacebook() {
    track("frame_facebook");
    const blob = await canvasToBlob(canvasRef.current!);
    const hold = mustHold();
    if (!hold) saveBlob(blob, fileName(), ui);
    setResult({ url: URL.createObjectURL(blob), hold, inApp: inAppBrowser() });
  }
  function closeSheet() {
    if (result) URL.revokeObjectURL(result.url);
    setResult(null);
  }

  const num = (n: number) => (lang === "bn" ? toBnDigits(n) : String(n));
  const step = (n: number, done: boolean) => (
    <span className={clsx("flex size-7 shrink-0 items-center justify-center rounded-full font-display text-[15px] font-bold",
      done ? "bg-brand text-white" : "bg-brand-soft text-brand-dark")} aria-hidden>
      {done ? <Check className="size-4" strokeWidth={3} /> : num(n)}
    </span>
  );
  const steps = result ? [result.hold ? t.stepHold : t.stepSaved, result.inApp ? t.stepOpenInApp : t.stepOpen, t.stepTap, t.stepPick] : [];

  return (
    <div className="pb-3">
      <header className="px-4 pt-3 pb-1">
        <h1 className="font-display text-[24px] leading-tight font-extrabold">{t.title}</h1>
        <p className="text-[15px] text-muted">{t.subtitle}</p>
      </header>

      {/* Preview — cut to a circle, the way Facebook shows it; the saved picture is the full square */}
      <div className="sticky top-14 z-20 bg-page/95 px-3 pt-2 pb-2 backdrop-blur">
        <div className="relative mx-auto w-fit overflow-hidden rounded-full bg-card shadow-[0_6px_24px_rgba(0,0,0,0.18)] ring-4 ring-card">
          <canvas ref={canvasRef} width={SIZE} height={SIZE} data-testid="frame-canvas" aria-label={t.title}
            className={clsx("block aspect-square h-[min(38dvh,400px)] w-auto max-w-full bg-chip", photo ? "cursor-grab touch-none" : "cursor-pointer")}
            onClick={() => { if (!photo && !busy) fileRef.current?.click(); }}
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} />
          {!photo && !busy && (
            <button type="button" onClick={() => fileRef.current?.click()}
              className="absolute inset-0 m-auto flex h-fit w-fit items-center gap-2 rounded-full bg-ink/80 px-5 py-2.5 text-[15px] font-bold text-white shadow-lg backdrop-blur">
              <Camera className="size-5" aria-hidden /> {p.tapToStart}
            </button>
          )}
          {busy && <div className="absolute inset-0 flex items-center justify-center bg-black/55 text-white"><Loader2 className="size-12 animate-spin" aria-label={p.processing} /></div>}
        </div>
        {photo && <p className="mt-1.5 flex items-center justify-center gap-1 text-[14px] text-muted"><Hand className="size-4 shrink-0" aria-hidden /> {p.adjustHint}</p>}
      </div>

      <div className="space-y-3 px-3 pt-1">
        {/* 1 — photo */}
        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-[17px] font-bold">{step(1, !!photo)} {p.step1}</h2>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy}
            className={clsx("flex w-full items-center justify-center gap-2 rounded-xl font-bold transition active:scale-[0.99]",
              photo ? "h-12 bg-chip text-[16px] text-ink active:bg-chip-hover" : "h-14 bg-brand text-[18px] text-white shadow-sm active:bg-brand-dark")}>
            <Camera className="size-6" aria-hidden /> {photo ? p.changePhoto : p.pickPhoto}
          </button>
          {photo && (
            <div className="mt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-bold">{p.adjust}</h3>
                <button type="button" onClick={() => setView(startView(photo.src, holeOf(frame)))}
                  className="flex shrink-0 items-center gap-1 rounded-full bg-chip px-3 py-1.5 text-[14px] font-semibold active:bg-chip-hover">
                  <RotateCcw className="size-4" aria-hidden /> {p.reset}
                </button>
              </div>
              <MovePad t={p} onMove={(dx, dy) => change((v) => ({ ...v, dx: v.dx + dx, dy: v.dy + dy }))}
                onZoom={(dir) => change((v) => ({ ...v, zoom: v.zoom * 1.08 ** dir }))} />
            </div>
          )}
          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-brand-dark">
            <ShieldCheck className="size-4 shrink-0" aria-hidden /> {p.privacy}
          </p>
        </section>

        {/* 2 — frame */}
        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-[17px] font-bold">{step(2, !!photo)} {t.choose}</h2>
          <div className="space-y-3">
            {frameRows.map((row, r) => (
              <div key={r} className="grid grid-cols-4 gap-3">
                {row.map((id, i) => (
                  <button key={id} type="button" onClick={() => pickFrame(id)} aria-pressed={id === frame} aria-label={`${t.frameName} ${num(r * 4 + i + 1)}`}
                    className={clsx("relative aspect-square rounded-full transition", id === frame ? "ring-3 ring-brand ring-offset-2" : "ring-1 ring-line")}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={frameAsset(id, true)} alt="" width={90} height={90} className="block size-full rounded-full bg-chip object-cover" />
                    <DiscOverlay {...symbolSpots[id]} size={SIZE} />
                    {id === frame && <CircleCheck className="absolute -top-1 -right-1 size-6 rounded-full bg-white text-brand" aria-hidden />}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* 3 — in the normal flow, not floating: a bar this tall covered the controls */}
        {photo && <section className="space-y-2 rounded-2xl bg-card p-4 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-[17px] font-bold">{step(3, false)} {t.finish}</h2>
          <button type="button" onClick={toFacebook}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#1877f2] text-[17px] font-bold text-white transition active:scale-[0.98] active:bg-[#145dbf]">
            <FacebookIcon className="size-6" /> {t.toFacebook}
          </button>
          <button type="button" onClick={download}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-chip text-[16px] font-bold transition active:scale-[0.98] active:bg-chip-hover">
            <Download className="size-5" aria-hidden /> {t.downloadOnly}
          </button>
        </section>}
      </div>

      <ShareSheet open={!!result} onClose={closeSheet} apps={[]} onPick={() => {}}
        labels={{ shareTo: t.sheetTitle, facebook: "", whatsapp: "", messenger: "", copyLink: "", more: "", cancel: t.close }}>
        {result && <div data-testid={result.hold ? "frame-sheet-hold" : "frame-sheet-saved"}>
          <h2 className="text-center font-display text-[20px] leading-tight font-extrabold">{t.sheetTitle}</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={result.url} alt={t.ready} className={clsx("mx-auto my-3 rounded-xl shadow-md", result.hold ? "w-56" : "w-32")} />
          <ol className="space-y-2.5">
            {steps.map((text, i) => (
              <li key={text} className="flex items-start gap-2.5 text-[16px] leading-snug">{step(i + 1, i === 0 && !result.hold)}<span className="pt-0.5">{text}</span></li>
            ))}
          </ol>
          {!result.inApp && (
            <button type="button" onClick={openFacebookProfile}
              className="mt-4 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#1877f2] text-[17px] font-bold text-white active:bg-[#145dbf]">
              <FacebookIcon className="size-6" /> {t.openFacebook}
            </button>
          )}
        </div>}
      </ShareSheet>

      {overlay}
    </div>
  );
}
