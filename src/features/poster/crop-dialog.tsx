"use client";

import { useEffect, useRef, useState } from "react";
import { Check, RotateCw, X, ZoomIn, ZoomOut } from "lucide-react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { findFace } from "./vision";

type CropT = Pick<Dictionary["poster"], "cropTitle" | "cropHint" | "cancel" | "smaller" | "bigger" | "rotate" | "cropDone">;
type View = { rot: number; zoom: number; cx: number; cy: number }; // centre in rotated-image pixels

const MAX_ZOOM = 6;
// Poster default: 3:4 frame (a normal portrait phone photo fits it exactly), 1600px out for the photo pipeline.
// Supporter avatar: 1:1 frame with a circle guide, small output.

/** Size of the rotated image and of the crop at a given zoom (zoom 1 = largest crop that fits). */
function geometry(src: HTMLCanvasElement, v: View, aspect: number) {
  const rw = v.rot % 180 ? src.height : src.width;
  const rh = v.rot % 180 ? src.width : src.height;
  const cw = Math.min(rw, rh * aspect) / v.zoom;
  return { rw, rh, cw, ch: cw / aspect };
}

function clampView(src: HTMLCanvasElement, v: View, aspect: number): View {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, v.zoom));
  const { rw, rh, cw, ch } = geometry(src, { ...v, zoom }, aspect);
  return { rot: v.rot, zoom, cx: Math.min(rw - cw / 2, Math.max(cw / 2, v.cx)), cy: Math.min(rh - ch / 2, Math.max(ch / 2, v.cy)) };
}

/** Draw the cropped part of the (rotated) image so it fills a w×h target. */
function drawCrop(ctx: CanvasRenderingContext2D, src: HTMLCanvasElement, v: View, w: number, h: number, aspect: number) {
  const { rw, rh, cw } = geometry(src, v, aspect);
  const s = w / cw;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingQuality = "high";
  ctx.translate(w / 2, h / 2);
  ctx.scale(s, s);
  ctx.translate(-v.cx + rw / 2, -v.cy + rh / 2);
  ctx.rotate((v.rot * Math.PI) / 180);
  ctx.drawImage(src, -src.width / 2, -src.height / 2);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function initialView(src: HTMLCanvasElement, aspect: number): View {
  // No face yet: centre horizontally, keep the top (heads are usually in the upper part).
  const v = { rot: 0, zoom: 1, cx: src.width / 2, cy: 0 };
  return clampView(src, v, aspect);
}

/**
 * Full-screen crop step shown after a photo is picked: drag to move, pinch or buttons to zoom, rotate.
 * Pre-framed around the detected face, so most people can just press "Continue".
 */
export function CropDialog({ src, t, onDone, onCancel, aspect = 3 / 4, outMax = 1600, autoFace = true, round = false }: {
  src: HTMLCanvasElement; t: CropT; onDone: (cropped: HTMLCanvasElement) => void; onCancel: () => void;
  /** frame width / height */ aspect?: number; /** longest output side */ outMax?: number;
  /** pre-frame the face (loads the MediaPipe models — skip for light pages) */ autoFace?: boolean;
  /** circle guide instead of the face oval (avatars) */ round?: boolean;
}) {
  const [view, setView] = useState<View>(() => initialView(src, aspect));
  const touched = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Frame the face automatically (if the user hasn't moved anything yet).
  useEffect(() => {
    if (!autoFace) return;
    let alive = true;
    findFace(src).then((f) => {
      if (!alive || !f || touched.current) return;
      const maxCw = Math.min(src.width, src.height * aspect);
      const cw = Math.min(maxCw, f.width * 3.4); // head + shoulders + some chest
      const ch = cw / aspect;
      setView(clampView(src, { rot: 0, zoom: maxCw / cw, cx: f.eyeX, cy: f.eyeY - ch * 0.34 + ch / 2 }, aspect));
    }).catch(() => {});
    return () => { alive = false; };
  }, [src, aspect, autoFace]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
    drawCrop(c.getContext("2d")!, src, view, c.width, c.height, aspect);
  }, [src, view, aspect]);

  // --- gestures ---
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);
  const update = (fn: (v: View) => View) => { touched.current = true; setView((v) => clampView(src, fn(v), aspect)); };
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: view.zoom };
    }
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const zoom = pinch.current.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.dist);
      update((v) => ({ ...v, zoom }));
    } else if (pointers.current.size === 1) {
      const k = geometry(src, view, aspect).cw / e.currentTarget.getBoundingClientRect().width; // screen px → image px
      const dx = (e.clientX - prev.x) * k, dy = (e.clientY - prev.y) * k;
      update((v) => ({ ...v, cx: v.cx - dx, cy: v.cy - dy }));
    }
  };
  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  function finish() {
    const { cw, ch } = geometry(src, view, aspect);
    const k = Math.min(1, outMax / Math.max(cw, ch));
    const out = document.createElement("canvas");
    out.width = Math.max(1, Math.round(cw * k)); out.height = Math.max(1, Math.round(ch * k));
    drawCrop(out.getContext("2d")!, src, view, out.width, out.height, aspect);
    onDone(out);
  }

  const btn = "flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl bg-white/12 text-[13px] font-semibold text-white active:bg-white/25";
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#111] text-white" role="dialog" aria-modal="true" aria-label={t.cropTitle}>
      <div className="flex items-center gap-2 px-3 pt-3">
        <button type="button" onClick={onCancel} aria-label={t.cancel}
          className="flex size-11 items-center justify-center rounded-full bg-white/12 active:bg-white/25"><X className="size-6" /></button>
        <h2 className="flex-1 text-center text-[18px] font-bold">{t.cropTitle}</h2>
        <span className="size-11" />
      </div>
      <p className="px-6 pt-1 text-center text-[14px] leading-snug text-white/75">{t.cropHint}</p>

      <div className="flex min-h-0 flex-1 items-center justify-center p-4">
        <div className="relative overflow-hidden rounded-xl ring-2 ring-white/80"
          style={{ aspectRatio: String(aspect), width: `min(100%, calc((100dvh - 290px) * ${aspect}))` }}>
          <canvas ref={canvasRef} className="block size-full touch-none cursor-grab"
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
          {/* face guide + thirds — shows where the head should go */}
          <div className="pointer-events-none absolute inset-0">
            {round
              ? <div className="absolute inset-[3%] rounded-full border-2 border-dashed border-white/80 shadow-[0_0_0_999px_rgba(0,0,0,.35)]" />
              : <div className="absolute top-[12%] left-1/2 h-[38%] w-[46%] -translate-x-1/2 rounded-[50%] border-2 border-dashed border-white/70" />}
            <div className="absolute inset-y-0 left-1/3 w-px bg-white/20" /><div className="absolute inset-y-0 left-2/3 w-px bg-white/20" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-white/20" /><div className="absolute inset-x-0 top-2/3 h-px bg-white/20" />
          </div>
        </div>
      </div>

      <div className="space-y-3 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        <div className="flex gap-2">
          <button type="button" className={btn} onClick={() => update((v) => ({ ...v, zoom: v.zoom / 1.15 }))}><ZoomOut className="size-5" aria-hidden />{t.smaller}</button>
          <button type="button" className={btn} onClick={() => update((v) => ({ ...v, zoom: v.zoom * 1.15 }))}><ZoomIn className="size-5" aria-hidden />{t.bigger}</button>
          <button type="button" className={btn} onClick={() => update((v) => {
            // rotate 90° clockwise around the current centre
            const { rh } = geometry(src, v, aspect);
            return { ...v, rot: (v.rot + 90) % 360, zoom: 1, cx: rh - v.cy, cy: v.cx };
          })}><RotateCw className="size-5" aria-hidden />{t.rotate}</button>
        </div>
        <button type="button" onClick={finish}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[18px] font-bold text-white active:bg-brand-dark">
          <Check className="size-6" aria-hidden /> {t.cropDone}
        </button>
      </div>
    </div>
  );
}
