"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Download, Loader2, Minus, Plus, RotateCcw, Share2, ShieldCheck, Sun, X, CircleCheck, TriangleAlert } from "lucide-react";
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
      requestAnimationFrame(() => canvasRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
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

  return (
    <div className="space-y-3 p-3">
      {/* Header + steps */}
      <section className="rounded-xl bg-card p-4 shadow-sm">
        <h1 className="font-display text-2xl font-extrabold">{t.title}</h1>
        <p className="text-muted">{t.subtitle}</p>
        <ol className="mt-3 grid grid-cols-3 gap-2 text-center text-[14px] font-semibold">
          {[t.step1, t.step2, t.step3].map((s, i) => {
            const done = i === 0 ? hasPhoto : i === 1 ? hasPhoto && !!name : false;
            return (
              <li key={s} className={clsx("rounded-lg py-2", done ? "bg-brand text-white" : "bg-brand-soft text-brand-dark")}>
                <span className="block font-display text-lg leading-none">{lang === "bn" ? ["১", "২", "৩"][i] : i + 1}</span>{s}
              </li>
            );
          })}
        </ol>
      </section>

      {/* Preview */}
      <section className="overflow-hidden rounded-xl bg-card shadow-sm">
        <div className="relative">
          <canvas
            ref={canvasRef}
            width={tpl.width} height={tpl.height}
            className={clsx("block h-auto w-full bg-chip", photo && "cursor-grab touch-none")}
            style={{ aspectRatio: `${tpl.width} / ${tpl.height}` }}
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
            aria-label={t.title}
          />
          {status === "processing" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/55 text-center text-white">
              <Loader2 className="size-12 animate-spin" aria-hidden />
              <p className="text-xl font-bold">{t.processing}</p>
              <p className="px-6 text-[15px] opacity-90">{t.processingFirst}</p>
            </div>
          )}
        </div>

        {/* Design picker — horizontal like Facebook stories */}
        <div className="border-t border-line px-3 pt-3 pb-2">
          <h2 className="mb-2 text-[15px] font-bold text-muted">{t.chooseDesign}</h2>
          <div className="-mx-3 flex snap-x gap-2 overflow-x-auto px-3 pb-1">
            {templates.map((x) => (
              <button key={x.id} type="button" onClick={() => setTplId(x.id)} aria-pressed={x.id === tplId}
                className={clsx("relative shrink-0 snap-start overflow-hidden rounded-lg ring-offset-2 transition",
                  x.id === tplId ? "ring-3 ring-brand" : "ring-1 ring-line opacity-85")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={templateAsset(x.id, "thumb")} alt="" width={72} height={x.height === x.width ? 72 : 90}
                  className="block h-[90px] w-[72px] object-cover" loading="lazy" />
                {x.id === tplId && <CircleCheck className="absolute top-1 right-1 size-5 rounded-full bg-white text-brand" aria-hidden />}
              </button>
            ))}
          </div>
        </div>
      </section>

      {notice && (
        <p className="flex items-start gap-2 rounded-xl bg-gold-soft p-3 text-[15px] font-medium text-[#6b5400]">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden /> {notice === "noFace" ? t.noFace : t.manyFaces}
        </p>
      )}

      {/* Photo button */}
      <section className="rounded-xl bg-card p-4 shadow-sm">
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
        <button type="button" onClick={() => fileRef.current?.click()} disabled={status === "processing"}
          className={clsx("flex h-14 w-full items-center justify-center gap-2 rounded-lg text-[18px] font-bold shadow-sm",
            hasPhoto ? "bg-chip text-ink active:bg-chip-hover" : "bg-brand text-white active:bg-brand-dark")}>
          <Camera className="size-6" aria-hidden /> {hasPhoto ? t.changePhoto : t.pickPhoto}
        </button>
        {!hasPhoto && <p className="mt-2 text-[15px] text-muted">{t.photoTip}</p>}
        <p className="mt-2 flex items-center gap-1.5 text-sm text-brand-dark">
          <ShieldCheck className="size-4 shrink-0" aria-hidden /> {t.privacy}
        </p>
      </section>

      {/* Name + position */}
      <section className="space-y-3 rounded-xl bg-card p-4 shadow-sm">
        <label className="block">
          <span className="mb-1 block font-bold">{t.yourName}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="name"
            placeholder={t.namePlaceholder}
            className="h-12 w-full rounded-lg border border-line bg-page px-3 text-[17px] outline-none focus:border-brand focus:bg-card focus:ring-2 focus:ring-brand/20" />
        </label>
        <label className="block">
          <span className="mb-1 block font-bold">{t.yourRole}</span>
          <input value={role} onChange={(e) => setRole(e.target.value)} maxLength={40}
            placeholder={t.rolePlaceholder}
            className="h-12 w-full rounded-lg border border-line bg-page px-3 text-[17px] outline-none focus:border-brand focus:bg-card focus:ring-2 focus:ring-brand/20" />
          <span className="mt-1 block text-sm text-muted">{t.roleHint}</span>
        </label>
      </section>

      {/* Adjust */}
      {hasPhoto && (
        <section className="rounded-xl bg-card p-4 shadow-sm">
          <h2 className="font-bold">{t.adjust}</h2>
          <p className="mb-3 text-sm text-muted">{t.adjustHint}</p>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: t.smaller, Icon: Minus, on: () => setAdjust((s) => ({ ...s, zoom: Math.max(0.4, s.zoom - 0.08) })) },
              { label: t.bigger, Icon: Plus, on: () => setAdjust((s) => ({ ...s, zoom: Math.min(2.5, s.zoom + 0.08) })) },
              { label: t.brighter, Icon: Sun, on: () => setAdjust((s) => ({ ...s, bright: s.bright >= 1.3 ? 1 : s.bright + 0.1 })) },
              { label: t.reset, Icon: RotateCcw, on: () => setAdjust(defaultAdjust) },
            ].map(({ label, Icon, on }) => (
              <button key={label} type="button" onClick={on}
                className="flex flex-col items-center gap-1 rounded-lg bg-chip py-2 text-[14px] font-semibold active:bg-chip-hover">
                <Icon className="size-5" aria-hidden /> {label}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Actions — sticky above the tab bar so they're always reachable */}
      <div className="sticky bottom-[76px] z-20 grid grid-cols-2 gap-2 rounded-xl bg-card/95 p-2 shadow-lg ring-1 ring-line backdrop-blur">
        <button type="button" onClick={download} disabled={!hasPhoto}
          className="flex h-14 items-center justify-center gap-2 rounded-lg bg-brand text-[17px] font-bold text-white active:bg-brand-dark disabled:opacity-40">
          <Download className="size-6" aria-hidden /> {t.download}
        </button>
        <button type="button" onClick={share} disabled={!hasPhoto}
          className="flex h-14 items-center justify-center gap-2 rounded-lg bg-[#1877f2] text-[17px] font-bold text-white active:bg-[#145dbf] disabled:opacity-40">
          <Share2 className="size-6" aria-hidden /> {t.shareBtn}
        </button>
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
