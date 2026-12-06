"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Camera, Check, CircleCheck, Download, Hand, Loader2, RotateCcw, Share2, ShieldCheck, Sun, TriangleAlert, X, ZoomIn, ZoomOut } from "lucide-react";
import clsx from "clsx";
import type { Dictionary } from "@/i18n/get-dictionary";
import { templates, templateAsset, type PosterTemplate } from "./templates";
import { composePoster, defaultAdjust, type Adjust, type Fonts, type Layers } from "./compose";
import { preparePhoto, warmUp, type PreparedPhoto } from "./vision";

type Status = "idle" | "processing" | "ready" | "error";
type T = Dictionary["poster"];

const layerCache = new Map<string, Promise<Layers>>();
function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
function loadLayers(id: string) {
  let p = layerCache.get(id);
  if (!p) {
    p = Promise.all([loadImage(templateAsset(id, "below")), loadImage(templateAsset(id, "above"))]).then(([below, above]) => ({ below, above }));
    layerCache.set(id, p);
  }
  return p;
}

/** Grey silhouette used before the user picks a photo (same geometry as the design files). */
let silhouette: Promise<PreparedPhoto> | null = null;
function loadSilhouette() {
  silhouette ??= loadImage("/img/silhouette.svg").then((img) => {
    const c = document.createElement("canvas");
    c.width = 840; c.height = 1080;
    c.getContext("2d")!.drawImage(img, 0, 0, 840, 1080);
    return { cutout: c, face: { eyeX: 420, eyeY: 300, width: 294, roll: 0 }, faceCount: 1 };
  });
  return silhouette;
}

function readFonts(): Fonts {
  const s = getComputedStyle(document.documentElement);
  return {
    display: s.getPropertyValue("--font-baloo").trim() || "sans-serif",
    body: s.getPropertyValue("--font-hind").trim() || "sans-serif",
  };
}

const inAppBrowser = () => /FBAN|FBAV|FB_IAB|FBIOS|Instagram|Messenger|Line\//i.test(navigator.userAgent);

export function PosterMaker({ t, lang }: { t: T; lang: "bn" | "en" }) {
  const [status, setStatus] = useState<Status>("idle");
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [tplId, setTplId] = useState(templates[0].id);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [adjust, setAdjust] = useState<Adjust>(defaultAdjust);
  const [notice, setNotice] = useState<"noFace" | "manyFaces" | null>(null);
  const [result, setResult] = useState<{ url: string; manual: boolean } | null>(null);
  const [toast, setToast] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const fontsRef = useRef<Fonts | null>(null);
  const tpl = templates.find((x) => x.id === tplId) as PosterTemplate;

  useEffect(() => {
    warmUp();
    templates.forEach((x) => void loadLayers(x.id));
  }, []);

  // Redraw whenever anything changes.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const fonts = (fontsRef.current ??= readFonts());
      await Promise.all([
        document.fonts.load(`800 40px ${fonts.display}`),
        document.fonts.load(`700 26px ${fonts.body}`),
      ]).catch(() => {});
      const [layers, sil] = await Promise.all([loadLayers(tpl.id), loadSilhouette()]);
      if (cancelled || !canvasRef.current) return;
      const shownName = name || (photo ? "" : t.yourName);
      composePoster(canvasRef.current, tpl, layers, photo ?? sil, photo ? adjust : defaultAdjust, shownName, role || t.defaultRole, fonts);
    })();
    return () => { cancelled = true; };
  }, [tpl, photo, adjust, name, role, t]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setStatus("processing");
    setNotice(null);
    try {
      const p = await preparePhoto(file);
      setPhoto(p);
      setAdjust(defaultAdjust);
      setNotice(!p.face ? "noFace" : p.faceCount > 1 ? "manyFaces" : null);
      setStatus("ready");
    } catch (err) {
      console.error(err);
      setStatus(photo ? "ready" : "error");
      setNotice(null);
      alert(t.error);
    }
  }

  // --- drag & pinch on the preview ---
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!photo) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: adjust.zoom };
    }
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !photo) return;
    const scale = tpl.width / e.currentTarget.getBoundingClientRect().width;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const z = pinch.current.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.dist);
      setAdjust((s) => ({ ...s, zoom: Math.min(2.5, Math.max(0.4, z)) }));
    } else if (pointers.current.size === 1) {
      const dx = (e.clientX - prev.x) * scale, dy = (e.clientY - prev.y) * scale;
      setAdjust((s) => ({ ...s, dx: s.dx + dx, dy: s.dy + dy }));
    }
  };
  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  const exportBlob = useCallback(
    () => new Promise<Blob>((resolve, reject) => canvasRef.current!.toBlob((b) => (b ? resolve(b) : reject()), "image/jpeg", 0.92)),
    [],
  );
  const fileName = "komol-poster.jpg";

  async function download() {
    const blob = await exportBlob();
    const url = URL.createObjectURL(blob);
    if (inAppBrowser()) { setResult({ url, manual: true }); return; }
    const a = document.createElement("a");
    a.href = url; a.download = fileName;
    document.body.appendChild(a); a.click(); a.remove();
    setResult({ url, manual: false });
    setToast(true);
    setTimeout(() => setToast(false), 2500);
  }

  async function share() {
    const blob = await exportBlob();
    const file = new File([blob], fileName, { type: "image/jpeg" });
    const site = window.location.origin + (lang === "en" ? "/en/poster" : "/poster");
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: `${t.shareText} ${site}` }); } catch { /* cancelled */ }
      return;
    }
    // No file sharing (e.g. desktop or in-app browser): save first, then share the link.
    await download();
    window.open(`https://wa.me/?text=${encodeURIComponent(`${t.shareText} ${site}`)}`, "_blank", "noopener");
  }

  const hasPhoto = !!photo && status !== "processing";

  const step = (n: number, done: boolean) => (
    <span className={clsx("flex size-7 shrink-0 items-center justify-center rounded-full font-display text-[15px] font-bold",
      done ? "bg-brand text-white" : "bg-brand-soft text-brand-dark")} aria-hidden>
      {done ? <Check className="size-4" strokeWidth={3} /> : lang === "bn" ? "০১২৩৪৫"[n] : n}
    </span>
  );
  const nudge = (d: Partial<Adjust>) => setAdjust((s) => ({
    ...s, dx: s.dx + (d.dx ?? 0), dy: s.dy + (d.dy ?? 0),
    zoom: Math.min(2.5, Math.max(0.4, s.zoom + (d.zoom ?? 0))),
  }));
  const input = "h-12 w-full rounded-xl border border-line bg-page px-3.5 text-[17px] outline-none transition focus:border-brand focus:bg-card focus:ring-3 focus:ring-brand/15";

  return (
    <div className="pb-3">
      <header className="px-4 pt-4 pb-1">
        <h1 className="font-display text-[24px] leading-tight font-extrabold">{t.title}</h1>
        <p className="text-[15px] text-muted">{t.subtitle}</p>
      </header>

      {/* Preview — pinned under the top bar so every change below is visible while editing */}
      <div className="sticky top-14 z-20 bg-page/95 px-3 pt-2 pb-2 backdrop-blur">
        <div className="relative mx-auto w-fit overflow-hidden rounded-2xl bg-card shadow-[0_6px_24px_rgba(0,0,0,0.14)] ring-1 ring-black/5">
          <canvas
            ref={canvasRef}
            width={tpl.width} height={tpl.height}
            className={clsx("block h-[min(40dvh,500px)] w-auto max-w-full bg-chip", photo ? "cursor-grab touch-none" : "cursor-pointer")}
            style={{ aspectRatio: `${tpl.width} / ${tpl.height}` }}
            onClick={() => { if (!photo && status !== "processing") fileRef.current?.click(); }}
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
            aria-label={t.title}
          />
          {!photo && status !== "processing" && (
            <button type="button" onClick={() => fileRef.current?.click()}
              className="absolute inset-0 m-auto flex h-fit w-fit items-center gap-2 rounded-full bg-ink/80 px-5 py-2.5 text-[15px] font-bold text-white shadow-lg backdrop-blur">
              <Camera className="size-5" aria-hidden /> {t.tapToStart}
            </button>
          )}
          {status === "processing" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/55 text-center text-white">
              <Loader2 className="size-12 animate-spin" aria-hidden />
              <p className="text-xl font-bold">{t.processing}</p>
              <p className="px-6 text-[15px] opacity-90">{t.processingFirst}</p>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3 px-3 pt-1">
        {notice && (
          <p className="flex items-start gap-2 rounded-xl bg-gold-soft p-3 text-[15px] font-medium text-[#6b5400]">
            <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden /> {notice === "noFace" ? t.noFace : t.manyFaces}
          </p>
        )}

        {/* 1 — photo */}
        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-[17px] font-bold">{step(1, hasPhoto)} {t.step1}</h2>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={status === "processing"}
            className={clsx("flex w-full items-center justify-center gap-2 rounded-xl font-bold transition active:scale-[0.99]",
              hasPhoto ? "h-12 bg-chip text-[16px] text-ink active:bg-chip-hover" : "h-14 bg-brand text-[18px] text-white shadow-sm active:bg-brand-dark")}>
            <Camera className="size-6" aria-hidden /> {hasPhoto ? t.changePhoto : t.pickPhoto}
          </button>
          {!hasPhoto && <p className="mt-2 text-[15px] leading-snug text-muted">{t.photoTip}</p>}
          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-brand-dark">
            <ShieldCheck className="size-4 shrink-0" aria-hidden /> {t.privacy}
          </p>
        </section>

        {/* Adjust — right after the photo, while the effect is on screen */}
        {hasPhoto && (
          <section className="rounded-2xl bg-card p-4 shadow-sm">
            <h2 className="text-[17px] font-bold">{t.adjust}</h2>
            <p className="mb-3 flex items-center gap-1 text-[14px] text-muted"><Hand className="size-4 shrink-0" aria-hidden /> {t.adjustHint}</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: t.smaller, Icon: ZoomOut, on: () => nudge({ zoom: -0.06 }) },
                { label: t.bigger, Icon: ZoomIn, on: () => nudge({ zoom: 0.06 }) },
                { label: t.brighter, Icon: Sun, on: () => setAdjust((s) => ({ ...s, bright: s.bright >= 1.3 ? 1 : s.bright + 0.1 })), active: adjust.bright > 1 },
                { label: t.moveUp, Icon: ArrowUp, on: () => nudge({ dy: -24 }) },
                { label: t.moveDown, Icon: ArrowDown, on: () => nudge({ dy: 24 }) },
                { label: t.reset, Icon: RotateCcw, on: () => setAdjust(defaultAdjust) },
              ].map(({ label, Icon, on, active }) => (
                <button key={label} type="button" onClick={on}
                  className={clsx("flex h-[60px] flex-col items-center justify-center gap-0.5 rounded-xl text-[14px] font-semibold transition active:scale-95",
                    active ? "bg-gold-soft text-[#6b5400]" : "bg-chip active:bg-chip-hover")}>
                  <Icon className="size-5" aria-hidden /> {label}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 2 — design */}
        <section className="rounded-2xl bg-card py-4 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 px-4 text-[17px] font-bold">{step(2, hasPhoto)} {t.chooseDesign}</h2>
          <div className="flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {templates.map((x) => (
              <button key={x.id} type="button" onClick={() => setTplId(x.id)} aria-pressed={x.id === tplId}
                className={clsx("relative shrink-0 snap-start overflow-hidden rounded-xl transition",
                  x.id === tplId ? "ring-3 ring-brand ring-offset-2" : "ring-1 ring-line")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={templateAsset(x.id, "thumb")} alt="" width={76} height={95}
                  className="block h-[95px] w-[76px] object-cover" loading="lazy" />
                {x.id === tplId && <CircleCheck className="absolute top-1 right-1 size-5 rounded-full bg-white text-brand" aria-hidden />}
              </button>
            ))}
          </div>
        </section>

        {/* 3 — name + position */}
        <section className="space-y-3 rounded-2xl bg-card p-4 shadow-sm">
          <h2 className="flex items-center gap-2 text-[17px] font-bold">{step(3, !!name.trim())} {t.nameTitle}</h2>
          <label className="block">
            <span className="mb-1 block text-[15px] font-semibold text-muted">{t.yourName}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="name"
              placeholder={t.namePlaceholder} className={input} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[15px] font-semibold text-muted">{t.yourRole}</span>
            <input value={role} onChange={(e) => setRole(e.target.value)} maxLength={40}
              placeholder={t.rolePlaceholder} className={input} />
            <span className="mt-1 block text-[13px] text-muted">{t.roleHint}</span>
          </label>
        </section>

        {/* Actions — sticky above the tab bar so they're always reachable */}
        {hasPhoto && <div className="sticky bottom-[76px] z-20 grid grid-cols-2 gap-2 rounded-2xl bg-card/95 p-2 shadow-[0_-2px_20px_rgba(0,0,0,0.12)] ring-1 ring-line backdrop-blur">
          <button type="button" onClick={download} disabled={!hasPhoto}
            className="flex h-13 items-center justify-center gap-2 rounded-xl bg-brand text-[17px] font-bold text-white transition active:scale-[0.98] active:bg-brand-dark disabled:opacity-40">
            <Download className="size-6" aria-hidden /> {t.download}
          </button>
          <button type="button" onClick={share} disabled={!hasPhoto}
            className="flex h-13 items-center justify-center gap-2 rounded-xl bg-[#1877f2] text-[17px] font-bold text-white transition active:scale-[0.98] active:bg-[#145dbf] disabled:opacity-40">
            <Share2 className="size-6" aria-hidden /> {t.shareBtn}
          </button>
        </div>}
      </div>

      {toast && (
        <div role="status" className="fixed inset-x-0 top-16 z-50 mx-auto w-fit rounded-full bg-ink px-5 py-2.5 font-semibold text-white shadow-lg">
          <CircleCheck className="mr-1 inline size-5 text-gold" aria-hidden /> {t.saved}
        </div>
      )}

      {/* In-app browsers (Facebook/Messenger) can't download — show the image to long-press. */}
      {result?.manual && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4" role="dialog" aria-modal="true">
          <button type="button" onClick={() => setResult(null)} aria-label="Close"
            className="ml-auto flex size-11 items-center justify-center rounded-full bg-white/15 text-white"><X className="size-6" /></button>
          <p className="my-3 text-center text-lg font-bold text-white">{t.longPress}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={result.url} alt={t.ready} className="mx-auto max-h-[75dvh] w-auto rounded-lg" />
        </div>
      )}
    </div>
  );
}
