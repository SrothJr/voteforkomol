"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Images, Loader2, Printer, X } from "lucide-react";
import { useShareUi } from "@/components/share-image-ui";
import { canvasToBlob, inAppBrowser, saveBlob } from "@/lib/share-image";
import { fill, getJson } from "./client";
import type { CardProps } from "./voter-card";
import type { BariResponse } from "./types";

type Page = { png: Blob; jpeg: Blob; url: string };
type Props = { area: string; bari: string; /** the whole bari when the page already has it (no পুরুষ/মহিলা filter) */ loaded: BariResponse | null; c: CardProps };

/** "Print this bari" button; opens the A4 pages (everybody of the bari) with PDF and picture downloads. */
export function BariSheet(props: Props) {
  const [open, setOpen] = useState(false);
  const { t } = props.c;
  return (
    <section className="space-y-3">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} data-testid="bari-sheet-open"
        className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[17px] font-bold text-white shadow-sm active:bg-brand-dark">
        {open ? <><X className="size-5" aria-hidden /> {t.sheetClose}</> : <><Printer className="size-5" aria-hidden /> {t.sheetOpen}</>}
      </button>
      {open && <SheetPages {...props} />}
    </section>
  );
}

function SheetPages({ area, bari, loaded, c }: Props) {
  const { t, n, areaOf, p } = c;
  const { ui, toast, overlay } = useShareUi(p);
  const [pages, setPages] = useState<Page[]>([]);
  const [total, setTotal] = useState(0);
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const place = areaOf(area);
  const done = total > 0 && pages.length === total;

  useEffect(() => {
    let stale = false;
    const urls: string[] = [];
    (async () => {
      try {
        let data = loaded;
        if (!data) {
          const got = await getJson<BariResponse>(`/api/voter-list/bari?area=${area}&key=${encodeURIComponent(bari)}`);
          if (stale) return;
          if (!got.ok) { setError(got.error); return; }
          data = got.data;
        }
        if (!place) return;
        const { drawSheetPage, sheetFonts, PER_PAGE } = await import("./bari-sheet-page");
        const fonts = await sheetFonts();
        const count = Math.ceil(data.voters.length / PER_PAGE);
        if (stale) return;
        setLabel(data.label); setTotal(count);
        const canvas = document.createElement("canvas");
        const info = { label: data.label, area: place, male: data.male, female: data.female, pages: count };
        for (let i = 0; i < count && !stale; i++) {
          drawSheetPage(canvas, fonts, info, data.voters.slice(i * PER_PAGE, (i + 1) * PER_PAGE), i);
          const png = await canvasToBlob(canvas, "image/png");
          const jpeg = await canvasToBlob(canvas, "image/jpeg", 0.88);
          if (stale) break;
          const url = URL.createObjectURL(png);
          urls.push(url);
          setPages((l) => [...l, { png, jpeg, url }]);
        }
        canvas.width = canvas.height = 0; // frees the memory at once on iPhones
      } catch (err) {
        console.error(err);
        if (!stale) setError("generic");
      }
    })();
    return () => { stale = true; urls.forEach((u) => URL.revokeObjectURL(u)); setPages([]); setTotal(0); };
  }, [area, bari, loaded, place, attempt]);

  // "রজব আলীর বাড়ী-0280-1.png": the bari's name makes the file easy to find
  const fileName = (ext: string, page?: number) =>
    `${label.replace(/[\\/:*?"<>|.]+/g, " ").trim().slice(0, 60)}-${area}${page === undefined ? "" : `-${page + 1}`}.${ext}`;

  async function savePdf() {
    if (inAppBrowser()) return toast(t.sheetOpenBrowser, 6000);
    setSaving(true);
    try {
      const [{ imagesToPdf }, { PAGE_W, PAGE_H }] = await Promise.all([import("@/lib/image-pdf"), import("./bari-sheet-page")]);
      const pdf = await imagesToPdf(pages.map((x) => ({ jpeg: x.jpeg, width: PAGE_W, height: PAGE_H })), label);
      if (saveBlob(pdf, fileName("pdf"), ui)) toast(t.sheetSaved);
    } finally { setSaving(false); }
  }
  async function savePictures() {
    if (inAppBrowser() && pages.length > 1) return toast(t.sheetOpenBrowser, 6000);
    setSaving(true);
    for (const [i, x] of pages.entries()) {
      saveBlob(x.png, fileName("png", i), ui);
      if (i < pages.length - 1) await new Promise((r) => setTimeout(r, 500)); // browsers drop downloads started at once
    }
    setSaving(false);
    if (!inAppBrowser()) toast(t.sheetSaved);
  }

  if (error) {
    return (
      <div className="space-y-2 rounded-2xl bg-card p-4 text-center shadow-sm" role="alert">
        <p className="font-semibold text-[#b3261e]">{(t.errors as Record<string, string>)[error] ?? t.errors.generic}</p>
        <button type="button" onClick={() => { setError(""); setAttempt((a) => a + 1); }} className="h-12 rounded-xl bg-brand px-6 font-bold text-white">{t.retry}</button>
      </div>
    );
  }
  const button = "flex min-h-13 items-center justify-center gap-2 rounded-xl px-2 py-2 text-[16px] leading-tight font-bold disabled:opacity-60";
  return (
    <div className="space-y-3 rounded-2xl bg-card p-3 shadow-sm" data-testid="bari-sheet" data-ready={done || undefined}>
      <p className="px-1 text-[14px] text-muted">{t.sheetHint}</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={savePdf} disabled={!done || saving} data-testid="sheet-pdf" className={`${button} bg-brand text-white active:bg-brand-dark`}>
          <FileText className="size-5 shrink-0" aria-hidden /> {t.sheetPdf}
        </button>
        <button type="button" onClick={savePictures} disabled={!done || saving} data-testid="sheet-png" className={`${button} bg-brand-soft text-brand active:opacity-80`}>
          <Images className="size-5 shrink-0" aria-hidden /> {fill(t.sheetPng, { n: n(total || 1) })}
        </button>
      </div>
      {!done && (
        <p className="flex items-center justify-center gap-2 p-2 font-semibold text-muted" role="status">
          <Loader2 className="size-5 animate-spin" aria-hidden /> {total ? fill(t.sheetMaking, { i: n(pages.length + 1), n: n(total) }) : t.loading}
        </p>
      )}
      <div className="space-y-3">
        {pages.map((x, i) => (
          <figure key={x.url} className="overflow-hidden rounded-xl ring-1 ring-line">
            {/* eslint-disable-next-line @next/next/no-img-element -- picture made on the device */}
            <img src={x.url} alt={`${label} — ${n(i + 1)}/${n(total)}`} className="aspect-[210/297] w-full" />
            <figcaption className="flex items-center justify-between gap-2 border-t border-line px-3 py-1.5">
              <span className="font-semibold text-muted">{fill(t.sheetPage, { i: n(i + 1), n: n(total) })}</span>
              <button type="button" onClick={() => { if (saveBlob(x.png, fileName("png", i), ui)) toast(t.sheetSaved); }}
                className="flex h-11 items-center gap-1.5 rounded-lg px-3 font-bold text-brand active:bg-page">
                <Download className="size-5" aria-hidden /> {t.sheetOnePng}
              </button>
            </figcaption>
          </figure>
        ))}
      </div>
      {overlay}
    </div>
  );
}
