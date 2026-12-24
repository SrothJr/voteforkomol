"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";
import clsx from "clsx";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { countries, countryName, flagUrl, popularCountries, searchCountries, type Country } from "./countries";

type T = Omit<Dictionary["probashi"], "staff">;

export function Flag({ code, className }: { code: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- tiny static file, lazy inside long lists
  return <img src={flagUrl(code)} alt="" width={28} height={21} loading="lazy" className={clsx("shrink-0 rounded-[4px] object-cover ring-1 ring-black/10", className ?? "h-[21px] w-7")} />;
}

/** A field that opens a full-screen, searchable list of countries (Bangla or English spelling). */
export function CountryPicker({ value, onChange, t, lang, invalid }: {
  value: string | null; onChange: (code: string) => void; t: T; lang: "bn" | "en"; invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  function close() { setOpen(false); button.current?.focus(); }
  return (
    <>
      <button ref={button} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" data-testid="country"
        className={clsx("flex h-13 w-full items-center gap-3 rounded-xl border bg-page px-3 text-left text-[17px]", invalid ? "border-flag" : "border-line")}>
        {value ? <><Flag code={value} /><span className="min-w-0 flex-1 truncate font-semibold">{countryName(value, lang)}</span></>
          : <span className="flex-1 text-muted">{t.countryPlaceholder}</span>}
        <ChevronDown className="size-5 text-muted" aria-hidden />
      </button>
      {open && createPortal(<Sheet value={value} t={t} lang={lang} onClose={close} onPick={(c) => { onChange(c); close(); }} />, document.body)}
    </>
  );
}

function Sheet({ value, t, lang, onClose, onPick }: { value: string | null; t: T; lang: "bn" | "en"; onClose: () => void; onPick: (code: string) => void }) {
  const [query, setQuery] = useState("");
  const typed = query.trim() !== "";
  const found = useMemo(() => searchCountries(query), [query]);

  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = before; window.removeEventListener("keydown", key); };
  }, [onClose]);

  const row = (c: Country) => (
    <li key={c.code}>
      <button type="button" onClick={() => onPick(c.code)} aria-pressed={value === c.code}
        className="flex min-h-13 w-full items-center gap-3 rounded-xl px-3 py-2 text-left active:bg-page">
        <Flag code={c.code} />
        <span className="min-w-0 flex-1 text-[17px] leading-snug font-semibold">{c[lang]}
          <span className="block text-[13px] font-normal text-muted">{c[lang === "bn" ? "en" : "bn"]}</span>
        </span>
        {value === c.code && <Check className="size-5 text-brand" aria-hidden />}
      </button>
    </li>
  );
  const heading = (s: string) => <h3 className="px-3 pt-3 pb-1 text-[14px] font-bold text-muted">{s}</h3>;

  return (
    <div className="fixed inset-0 z-50 flex justify-center bg-black/50" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={t.country} onClick={(e) => e.stopPropagation()}
        className="flex h-dvh w-full max-w-xl flex-col bg-card">
        <div className="flex items-center gap-2 border-b border-line p-3">
          <label className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-full bg-page px-4 focus-within:ring-2 focus-within:ring-brand">
            <Search className="size-5 shrink-0 text-muted" aria-hidden />
            <input autoFocus type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.countrySearch} aria-label={t.countrySearch}
              autoComplete="off" enterKeyHint="search" className="min-w-0 flex-1 bg-transparent text-[17px] outline-none"
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (typed && found[0]) onPick(found[0].code); } }} />
          </label>
          <button type="button" onClick={onClose} aria-label={t.close} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-chip active:bg-chip-hover"><X className="size-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-1 pb-safe">
          {typed ? (found.length ? <ul className="pt-1">{found.map(row)}</ul> : <p className="p-6 text-center text-muted">{t.countryNone}</p>)
            : <>{heading(t.countryPopular)}<ul>{popularCountries.map(row)}</ul>{heading(t.countryAll)}<ul>{countries.map(row)}</ul></>}
        </div>
      </div>
    </div>
  );
}
