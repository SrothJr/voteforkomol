"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Camera, Crop, Check, CircleCheck, Download, Hand, Link2, Loader2, MessageCircle, RotateCcw, Share2, ShieldCheck, Sun, SunDim, TriangleAlert, X, ZoomIn, ZoomOut } from "lucide-react";
import clsx from "clsx";
import type { Dictionary } from "@/i18n/get-dictionary";
import { templates, templateAsset, type PosterTemplate } from "./templates";
import { composePoster, defaultAdjust, type Adjust, type Fonts, type Layers } from "./compose";
import { loadSource, preparePhoto, warmUp, type PreparedPhoto } from "./vision";
import { CropDialog } from "./crop-dialog";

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
  const [toast, setToast] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [caption, setCaption] = useState(0); // index into t.captions, -1 = none
  const [cropSrc, setCropSrc] = useState<HTMLCanvasElement | null>(null);
  const [original, setOriginal] = useState<HTMLCanvasElement | null>(null);
  const blobRef = useRef<Promise<Blob> | null>(null);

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
    try {
      const src = await loadSource(file, 2400); // keep detail for tight crops (e.g. one person in a group photo)
      setOriginal(src);
      setCropSrc(src); // → crop step first
    } catch (err) {
      console.error(err);
      alert(t.error);
    }
  }

  async function process(cropped: HTMLCanvasElement) {
    setCropSrc(null);
    setStatus("processing");
    setNotice(null);
    try {
      const p = await preparePhoto(cropped);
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
  /** "poster-with-komol-1.jpg", "-2", … — easy to find in the phone's gallery / downloads. */
  const nextFileName = () => {
    let n = 1;
    try { n = Number(localStorage.getItem("posterCount") ?? 0) + 1; localStorage.setItem("posterCount", String(n)); } catch { /* private mode */ }
    return `poster-with-komol-${n}.jpg`;
  };
  const showToast = (msg: string, ms = 2800) => { setToast(msg); setTimeout(() => setToast(null), ms); };
  const siteLink = () => window.location.origin + (lang === "en" ? "/en/poster" : "/poster");

  async function saveFile(blob: Blob, fileName: string) {
    const url = URL.createObjectURL(blob);
    if (inAppBrowser()) { setResult({ url, manual: true }); return false; }
    const a = document.createElement("a");
    a.href = url; a.download = fileName;
    document.body.appendChild(a); a.click(); a.remove();
    setResult({ url, manual: false });
    return true;
  }

  async function download() {
    if (await saveFile(await exportBlob(), nextFileName())) showToast(t.saved);
  }

  function openShare() {
    blobRef.current = exportBlob(); // render now so the share call stays inside the tap gesture
    setSheet(true);
  }

  type App = "facebook" | "whatsapp" | "messenger" | "more";
  async function shareTo(app: App) {
    setSheet(false);
    const blob = await (blobRef.current ?? exportBlob());
    const name = nextFileName();
    const file = new File([blob], name, { type: "image/jpeg" });
    const text = caption >= 0 ? `${t.captions[caption]} ${siteLink()}` : "";
    const label = app === "more" ? "" : t[app];

    // Facebook drops any text that comes with a shared image, so the caption goes to the clipboard to paste.
    if (text && app === "facebook") {
      navigator.clipboard?.writeText(text).catch(() => {});
      showToast(t.captionCopied.replace("{app}", label), 7000);
    }

    // Phones: the system share sheet hands the image itself to Facebook / WhatsApp / Messenger.
    if (navigator.canShare?.({ files: [file] })) {
      if (label && !(text && app === "facebook")) showToast(t.pickApp.replace("{app}", label), 4000);
      try { await navigator.share(app === "facebook" || !text ? { files: [file] } : { files: [file], text }); } catch { /* cancelled */ }
      return;
    }
    // No image sharing here (computer, in-app browser): save the poster, then open the app with the site link.
    const linkText = text || `${t.shareText} ${siteLink()}`;
    if (app === "more") {
      try { await navigator.clipboard.writeText(linkText); showToast(t.linkCopied); } catch { await saveFile(blob, name); }
      return;
    }
    const saved = await saveFile(blob, name);
    if (saved && !(text && app === "facebook")) showToast(t.savedThenPost.replace("{app}", label), 4500);
    const link = encodeURIComponent(siteLink());
    const target = app === "facebook" ? `https://www.facebook.com/sharer/sharer.php?u=${link}`
      : app === "whatsapp" ? `https://wa.me/?text=${encodeURIComponent(linkText)}`
      : `fb-messenger://share/?link=${link}`;
    if (saved) window.open(target, "_blank", "noopener");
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
          {hasPhoto && original && (
            <button type="button" onClick={() => setCropSrc(original)}
              className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-chip text-[16px] font-bold active:bg-chip-hover">
              <Crop className="size-5" aria-hidden /> {t.recrop}
            </button>
          )}
          {!hasPhoto && <p className="mt-2 text-[15px] leading-snug text-muted">{t.photoTip}</p>}
          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-brand-dark">
            <ShieldCheck className="size-4 shrink-0" aria-hidden /> {t.privacy}
          </p>
        </section>

        {/* Adjust — right after the photo, while the effect is on screen */}
        {hasPhoto && (
          <section className="rounded-2xl bg-card p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[17px] font-bold">{t.adjust}</h2>
                <p className="flex items-center gap-1 text-[14px] text-muted"><Hand className="size-4 shrink-0" aria-hidden /> {t.adjustHint}</p>
              </div>
              <button type="button" onClick={() => setAdjust(defaultAdjust)}
                className="flex shrink-0 items-center gap-1 rounded-full bg-chip px-3 py-1.5 text-[14px] font-semibold active:bg-chip-hover">
                <RotateCcw className="size-4" aria-hidden /> {t.reset}
              </button>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {[
                { label: t.smaller, Icon: ZoomOut, on: () => nudge({ zoom: -0.06 }) },
                { label: t.bigger, Icon: ZoomIn, on: () => nudge({ zoom: 0.06 }) },
                { label: t.moveUp, Icon: ArrowUp, on: () => nudge({ dy: -24 }) },
                { label: t.moveDown, Icon: ArrowDown, on: () => nudge({ dy: 24 }) },
              ].map(({ label, Icon, on }) => (
                <button key={label} type="button" onClick={on}
                  className="flex h-[60px] flex-col items-center justify-center gap-0.5 rounded-xl bg-chip text-[14px] font-semibold transition active:scale-95 active:bg-chip-hover">
                  <Icon className="size-5" aria-hidden /> {label}
                </button>
              ))}
            </div>
            <label className="mt-4 block">
              <span className="mb-1 block text-[15px] font-semibold">{t.brightness}</span>
              <span className="flex items-center gap-3">
                <SunDim className="size-6 shrink-0 text-muted" aria-hidden />
                <input type="range" min={0.6} max={1.4} step={0.02} value={adjust.bright}
                  onChange={(e) => setAdjust((s) => ({ ...s, bright: Number(e.target.value) }))}
                  className="range-big w-full" aria-label={t.brightness} />
                <Sun className="size-7 shrink-0 text-[#c79a00]" aria-hidden />
              </span>
            </label>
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
          <button type="button" onClick={openShare} disabled={!hasPhoto}
            className="flex h-13 items-center justify-center gap-2 rounded-xl bg-[#1877f2] text-[17px] font-bold text-white transition active:scale-[0.98] active:bg-[#145dbf] disabled:opacity-40">
            <Share2 className="size-6" aria-hidden /> {t.shareBtn}
          </button>
        </div>}
      </div>

      {toast && (
        <div role="status" className="fixed inset-x-4 top-16 z-50 mx-auto w-fit max-w-md rounded-2xl bg-ink px-5 py-3 text-center font-semibold text-white shadow-lg">
          <CircleCheck className="mr-1 inline size-5 text-gold" aria-hidden /> {toast}
        </div>
      )}

      {cropSrc && <CropDialog src={cropSrc} t={t} onDone={process} onCancel={() => setCropSrc(null)} />}

      {/* Share sheet — pick the app, like the phone's own share menu */}
      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50" onClick={() => setSheet(false)} role="dialog" aria-modal="true" aria-label={t.shareTo}>
          <div className="mx-auto w-full max-w-xl rounded-t-3xl bg-card p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line" />
            <div className="max-h-[42dvh] overflow-y-auto">
              <h2 className="mb-2 text-[16px] font-bold">{t.captionTitle}</h2>
              <div className="space-y-2" role="radiogroup" aria-label={t.captionTitle}>
                {[...t.captions.map((c, i) => [i, c] as const), [-1, t.noCaption] as const].map(([i, c]) => (
                  <button key={i} type="button" role="radio" aria-checked={caption === i} onClick={() => setCaption(i)}
                    className={clsx("flex w-full items-start gap-2.5 rounded-xl border-2 p-3 text-left text-[15px] leading-snug transition",
                      caption === i ? "border-brand bg-brand-soft" : "border-line bg-card")}>
                    <span className={clsx("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2",
                      caption === i ? "border-brand bg-brand text-white" : "border-line")}>
                      {caption === i && <Check className="size-3" strokeWidth={4} aria-hidden />}
                    </span>
                    <span className={i === -1 ? "font-semibold text-muted" : ""}>{c}</span>
                  </button>
                ))}
              </div>
            </div>
            <h2 className="mt-4 mb-3 text-center text-[17px] font-bold">{t.shareTo}</h2>
            <div className="grid grid-cols-4 gap-2">
              {([
                ["facebook", t.facebook, "bg-[#1877f2]", <FacebookMark key="f" />],
                ["whatsapp", t.whatsapp, "bg-[#25d366]", <WhatsAppMark key="w" />],
                ["messenger", t.messenger, "bg-gradient-to-br from-[#00b2ff] to-[#a033ff]", <MessageCircle key="m" className="size-7" fill="currentColor" />],
                ["more", t.moreApps, "bg-chip !text-ink", <Link2 key="o" className="size-7" />],
              ] as const).map(([app, label, bg, icon]) => (
                <button key={app} type="button" onClick={() => shareTo(app)}
                  className="flex flex-col items-center gap-1.5 rounded-xl py-2 text-[14px] font-semibold active:bg-page">
                  <span className={clsx("flex size-14 items-center justify-center rounded-full text-white shadow-sm", bg)}>{icon}</span>
                  {label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setSheet(false)}
              className="mt-4 h-12 w-full rounded-xl bg-chip text-[16px] font-bold active:bg-chip-hover">{t.cancel}</button>
          </div>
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

// Brand marks (simple shapes; lucide has no brand icons).
function FacebookMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-8" fill="currentColor" aria-hidden>
      <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4V10.5H7.8v3h2.6V21h3.1z" />
    </svg>
  );
}
function WhatsAppMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-8" fill="currentColor" aria-hidden>
      <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3zm0 16.4c-1.4 0-2.8-.4-4-1.1l-.3-.2-2.7.7.7-2.6-.2-.3A7.4 7.4 0 1 1 12 19.4zm4.1-5.5c-.2-.1-1.3-.7-1.5-.7-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6 6 0 0 1-3-2.6c-.2-.4.2-.4.7-1.3.1-.1 0-.3 0-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.4c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.4c.1.1 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.4-.1 1.3-.5 1.5-1.1.2-.5.2-1 .1-1.1l-.4-.2z" />
    </svg>
  );
}
