"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronRight, Eye, EyeOff, Home, Loader2, LockKeyhole, LogOut, MapPin, Search, Users, X } from "lucide-react";
import clsx from "clsx";
import type { Dictionary } from "@/i18n/dictionaries/bn";
import { nameKey } from "@/features/voter-slip/search-key";
import { asciiDigits, fill, getJson, makeNum, postJson } from "./client";
import { BariCards, SearchCards, SegmentCards, type Segment } from "./card-lists";
import type { CardProps } from "./voter-card";
import type { AreasResponse, BariResponse, BarisResponse, Gender, ListArea, ListBari } from "./types";

type T = Dictionary["voterList"];
type Props = { t: T; slip: Dictionary["slip"]; p: Dictionary["photocard"]; lang: "bn" | "en" };

/** Where the agent is: kept in the address (?w=3&a=0289&b=<bari>&g=male&q=<name>) so the back button steps back. */
type Place = { ward?: number; area?: string; bari?: string; g: Gender | null; q?: string };

function readPlace(): Place {
  const s = new URLSearchParams(window.location.search);
  const ward = Number(s.get("w")) || undefined, g = s.get("g");
  return {
    ward: ward && ward >= 1 && ward <= 9 ? ward : undefined,
    area: /^\d{4}$/.test(s.get("a") ?? "") ? s.get("a")! : undefined,
    bari: s.get("b") || undefined,
    g: g === "male" || g === "female" ? g : null,
    q: s.get("q") || undefined,
  };
}
function placeUrl(p: Place): string {
  const s = new URLSearchParams();
  if (p.ward) s.set("w", String(p.ward));
  if (p.area) s.set("a", p.area);
  if (p.bari) s.set("b", p.bari);
  if (p.g) s.set("g", p.g);
  if (p.q) s.set("q", p.q);
  const qs = s.toString();
  return window.location.pathname + (qs ? `?${qs}` : "");
}

/** Voter list dashboard for campaign agents: password → union → ward → area → bari, with name search. */
export function VoterListApp({ t, slip, p, lang }: Props) {
  const [status, setStatus] = useState<"checking" | "locked" | "open" | "error">("checking");
  const [areas, setAreas] = useState<ListArea[]>([]);
  const [place, setPlace] = useState<Place>({ g: null });
  const [attempt, setAttempt] = useState(0);
  const n = useMemo(() => makeNum(lang), [lang]);

  useEffect(() => {
    let stale = false;
    (async () => {
      const got = await getJson<AreasResponse>("/api/voter-list/areas");
      if (stale) return;
      if (got.ok) { setAreas(got.data.areas); setPlace(readPlace()); setStatus("open"); }
      else setStatus(got.status === 401 ? "locked" : "error");
    })();
    return () => { stale = true; };
  }, [attempt]);

  useEffect(() => {
    const onPop = () => setPlace(readPlace());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = useCallback((next: Place, replace = false) => {
    window.history[replace ? "replaceState" : "pushState"](null, "", placeUrl(next));
    setPlace(next);
    if (!replace) window.scrollTo({ top: 0 });
  }, []);

  async function lock() {
    if (!window.confirm(t.lockConfirm)) return;
    await postJson("/api/voter-list/lock", {});
    setAreas([]); setStatus("locked");
    window.history.replaceState(null, "", window.location.pathname);
  }

  if (status === "checking") return <Centered><Loader2 className="size-7 animate-spin text-muted" aria-hidden /></Centered>;
  if (status === "locked") return <LockScreen t={t} onOpen={() => { setStatus("checking"); setAttempt((a) => a + 1); }} />;
  if (status === "error") {
    return (
      <Centered>
        <p className="font-semibold">{t.errors.generic}</p>
        <button type="button" onClick={() => { setStatus("checking"); setAttempt((a) => a + 1); }} className="mt-3 h-12 rounded-xl bg-brand px-6 font-bold text-white">{t.retry}</button>
      </Centered>
    );
  }
  return <Dashboard t={t} slip={slip} p={p} lang={lang} n={n} areas={areas} place={place} go={go} onLock={lock} />;
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-[50vh] flex-col items-center justify-center p-6 text-center">{children}</div>;
}

function LockScreen({ t, onOpen }: { t: T; onOpen: () => void }) {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!password.trim() || busy) return;
    setBusy(true); setError("");
    const got = await postJson("/api/voter-list/unlock", { password });
    setBusy(false);
    if (got.ok) return onOpen();
    setError((t.errors as Record<string, string>)[got.error] ?? t.errors.generic);
  }

  return (
    <div className="p-3">
      <form onSubmit={submit} className="mx-auto max-w-md rounded-2xl bg-card p-5 text-center shadow-sm" data-testid="voter-lock">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-gold-soft text-[#8a6d00]"><LockKeyhole className="size-8" aria-hidden /></span>
        <h1 className="mt-3 font-display text-2xl font-extrabold">{t.title}</h1>
        <p className="mt-1 text-muted">{t.lockBody}</p>
        <label className="mt-5 block text-left font-bold" htmlFor="vl-password">{t.passwordLabel}</label>
        <div className="relative mt-1">
          <input id="vl-password" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete="off" autoCapitalize="none" spellCheck={false} autoFocus
            className="h-13 w-full rounded-xl border border-line bg-page px-3 pr-12 text-[18px] outline-none focus:border-brand focus:bg-card" />
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={t.showPassword} aria-pressed={show}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted">
            {show ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
          </button>
        </div>
        {error && <p className="mt-3 rounded-xl bg-[#fdecea] p-3 font-semibold text-[#b3261e]" role="alert">{error}</p>}
        <button type="submit" disabled={busy || !password.trim()}
          className="mt-4 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[18px] font-bold text-white active:bg-brand-dark disabled:opacity-60">
          {busy ? <><Loader2 className="size-5 animate-spin" aria-hidden /> {t.checking}</> : t.enter}
        </button>
      </form>
    </div>
  );
}

type DashProps = Props & {
  n: (v: number | string) => string; areas: ListArea[]; place: Place;
  go: (p: Place, replace?: boolean) => void; onLock: () => void;
};

function Dashboard({ t, slip, p, lang, n, areas, place, go, onLock }: DashProps) {
  const byCode = useMemo(() => new Map(areas.map((a) => [a.code, a])), [areas]);
  const areaOf = useCallback((code: string) => byCode.get(code), [byCode]);
  const area = place.area ? byCode.get(place.area) : undefined;
  const ward = area?.ward ?? place.ward;
  const wardAreas = useMemo(() => areas.filter((a) => a.ward === ward), [areas, ward]);
  const c: CardProps = { t, slip, p, lang, n, areaOf };

  // bari names of the chosen area (one small request per area; also gives the bari's label for the path)
  const [baris, setBaris] = useState<{ area: string; list: ListBari[] } | null>(null);
  const [loadedBari, setLoadedBari] = useState<{ id: string; info: BariResponse } | null>(null);
  useEffect(() => {
    if (!area || baris?.area === area.code) return;
    let stale = false;
    (async () => {
      const got = await getJson<BarisResponse>(`/api/voter-list/baris?area=${area.code}`);
      if (!stale && got.ok) setBaris({ area: area.code, list: got.data.baris });
    })();
    return () => { stale = true; };
  }, [area, baris?.area]);
  const bari = area && place.bari ? baris?.list.find((b) => b.key === place.bari) : undefined;
  const bariId = `${area?.code}|${place.bari}`;
  const bariInfo = loadedBari?.id === bariId ? loadedBari.info : null;
  const onBariLoaded = useCallback((b: BariResponse) => setLoadedBari({ id: bariId, info: b }), [bariId]);

  // totals of the current place
  const sum = (list: { male: number; female: number }[]) =>
    list.reduce((s, a) => ({ male: s.male + a.male, female: s.female + a.female }), { male: 0, female: 0 });
  const totals = place.bari && area
    ? (bari ?? (bariInfo && { male: bariInfo.male, female: bariInfo.female }) ?? { male: 0, female: 0 })
    : area ? area : ward ? sum(wardAreas) : sum(areas);

  // the lists the cards come from: male list, then female list, area by area
  const genders: Gender[] = place.g ? [place.g] : ["male", "female"];
  const segKey = `${area?.code ?? ""}|${ward ?? ""}|${place.g ?? "all"}`;
  const segments = useMemo<Segment[]>(() => {
    const list = area ? [area] : ward ? wardAreas : [];
    return list.flatMap((a) => genders.map((g) => ({ area: a.code, gender: g, total: a[g] })));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- segKey covers area, ward and gender
  }, [segKey, wardAreas]);

  const searchScope = area?.name ?? (ward ? `${t.ward} ${n(ward)}` : t.union); // a bari's view searches its area

  return (
    <div className="space-y-3 p-3 pb-6">
      <header className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-sm">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-[#8a6d00]"><Users className="size-6" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl leading-tight font-extrabold">{t.title}</h1>
          <p className="text-[13px] leading-snug text-muted">{t.subtitle}</p>
        </div>
        <button type="button" onClick={onLock} className="flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[12px] font-semibold text-muted active:bg-page">
          <LogOut className="size-5" aria-hidden /> {t.lock}
        </button>
      </header>

      <SearchBox t={t} n={n} areas={areas} place={place} scopeName={searchScope} go={go} />

      <nav aria-label={t.title} className="flex flex-wrap items-center gap-1 px-1 text-[15px]" data-testid="place-path">
        <Crumb label={t.union} Icon={Home} onClick={ward || place.q ? () => go({ g: place.g }) : undefined} />
        {ward && <><Sep /><Crumb label={`${t.ward} ${n(ward)}`} onClick={area || place.q ? () => go({ ward, g: place.g }) : undefined} /></>}
        {area && <><Sep /><Crumb label={area.name} onClick={place.bari || place.q ? () => go({ ward, area: area.code, g: place.g }) : undefined} /></>}
        {area && place.bari && <><Sep /><Crumb label={bari?.label ?? bariInfo?.label ?? "…"} onClick={place.q ? () => go({ ...place, q: undefined }) : undefined} /></>}
      </nav>

      <Totals t={t} n={n} totals={totals} g={place.g} onPick={(g) => go({ ...place, g }, true)} />

      {place.q ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="font-bold">{fill(t.results, { q: place.q })}</h2>
            <button type="button" onClick={() => go({ ...place, q: undefined })} className="flex h-10 shrink-0 items-center gap-1 rounded-full bg-chip px-3 text-[14px] font-semibold active:bg-chip-hover">
              <X className="size-4" aria-hidden /> {t.clearSearch}
            </button>
          </div>
          <SearchCards key={`${place.q}|${segKey}`} q={place.q} scope={{ ward, area: area?.code }} gender={place.g} c={c} />
        </section>
      ) : !ward ? (
        <section>
          <h2 className="mb-2 px-1 font-bold">{t.pickWard}</h2>
          <div className="grid grid-cols-3 gap-2" data-testid="ward-tiles">
            {Array.from({ length: 9 }, (_, i) => i + 1).map((w) => {
              const tot = sum(areas.filter((a) => a.ward === w));
              return (
                <Tile key={w} onClick={() => go({ ward: w, g: place.g })}
                  title={`${t.ward} ${n(w)}`} count={n(place.g ? tot[place.g] : tot.male + tot.female)} />
              );
            })}
          </div>
        </section>
      ) : (
        <>
          {!area && (
            <section>
              <h2 className="mb-2 px-1 font-bold">{t.pickArea}</h2>
              <div className="overflow-hidden rounded-2xl bg-card shadow-sm" data-testid="area-tiles">
                {wardAreas.map((a) => (
                  <Row key={a.code} onClick={() => go({ ward, area: a.code, g: place.g })} Icon={MapPin}
                    title={a.name} sub={`${t.area} ${n(a.code)}`} count={n(place.g ? a[place.g] : a.male + a.female)} />
                ))}
              </div>
            </section>
          )}
          {area && !place.bari && (
            <BariList t={t} n={n} baris={baris?.area === area.code ? baris.list : null} g={place.g}
              onPick={(key) => go({ ward, area: area.code, bari: key, g: place.g })} />
          )}
          <section className="space-y-2">
            <h2 className="px-1 pt-1 font-bold">{place.bari ? t.bariCards : area ? t.areaCards : t.wardCards}</h2>
            {area && place.bari
              ? <BariCards key={`${area.code}|${place.bari}|${place.g}`} area={area.code} bari={place.bari} gender={place.g} c={c} onLoaded={onBariLoaded} />
              : <SegmentCards key={segKey} segments={segments} c={c} />}
          </section>
        </>
      )}
    </div>
  );
}

function Sep() { return <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />; }

function Crumb({ label, onClick, Icon }: { label: string; onClick?: () => void; Icon?: typeof Home }) {
  const inner = <>{Icon && <Icon className="size-4" aria-hidden />}{label}</>;
  return onClick
    ? <button type="button" onClick={onClick} className="flex min-h-9 items-center gap-1 rounded-full bg-brand-soft px-3 font-semibold text-brand active:opacity-80">{inner}</button>
    : <span className="flex min-h-9 items-center gap-1 px-2 font-bold" aria-current="location">{inner}</span>;
}

/** Totals of the current place; the three boxes are also the সবাই / পুরুষ / মহিলা switch. */
function Totals({ t, n, totals, g, onPick }: {
  t: T; n: (v: number) => string; totals: { male: number; female: number }; g: Gender | null; onPick: (g: Gender | null) => void;
}) {
  const boxes: { id: Gender | null; label: string; value: number }[] = [
    { id: null, label: t.all, value: totals.male + totals.female },
    { id: "male", label: t.male, value: totals.male },
    { id: "female", label: t.female, value: totals.female },
  ];
  return (
    <section className="rounded-2xl bg-card p-3 shadow-sm" data-testid="totals">
      <div className="mb-2 flex items-baseline justify-between gap-2 px-1">
        <h2 className="font-bold">{t.total}</h2>
        <span className="text-[13px] text-muted">{t.show}</span>
      </div>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t.show}>
        {boxes.map((b) => (
          <button key={b.label} type="button" role="radio" aria-checked={g === b.id} onClick={() => onPick(b.id)}
            className={clsx("rounded-xl px-1 py-2 text-center transition-colors",
              g === b.id ? "bg-brand text-white shadow" : "bg-page text-ink active:bg-chip")}>
            <span className="block text-[14px] font-semibold opacity-90">{b.label}</span>
            <span className="block font-display text-[22px] leading-tight font-extrabold">{n(b.value)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function Tile({ title, count, onClick }: { title: string; count: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="rounded-2xl bg-card px-2 py-3 text-center shadow-sm active:bg-page">
      <span className="block font-bold">{title}</span>
      <span className="mt-0.5 block font-display text-[20px] leading-tight font-extrabold text-brand">{count}</span>
    </button>
  );
}

function Row({ title, sub, count, onClick, Icon }: { title: string; sub?: string; count: string; onClick: () => void; Icon?: typeof Home }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left last:border-b-0 active:bg-page">
      {Icon && <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"><Icon className="size-5" aria-hidden /></span>}
      <span className="min-w-0 flex-1">
        <span className="font-voter block leading-snug font-bold">{title}</span>
        {sub && <span className="block text-[14px] text-muted">{sub}</span>}
      </span>
      <span className="shrink-0 font-display text-[18px] font-extrabold text-brand">{count}</span>
      <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
    </button>
  );
}

function BariList({ t, n, baris, g, onPick }: {
  t: T; n: (v: number) => string; baris: ListBari[] | null; g: Gender | null; onPick: (key: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const [all, setAll] = useState(false);
  const count = (b: ListBari) => (g ? b[g] : b.male + b.female);
  const list = useMemo(() => {
    if (!baris) return [];
    const f = filter.trim();
    if (!f) return baris;
    const k = nameKey(f);
    return baris.filter((b) => b.label.includes(f) || (k.length > 1 && nameKey(b.label).includes(k)));
  }, [baris, filter]);
  const shown = filter.trim() ? list.slice(0, 60) : all ? list : list.slice(0, 8);

  return (
    <section data-testid="bari-list">
      <h2 className="px-1 font-bold">{t.baris}</h2>
      <p className="mb-2 px-1 text-[13px] text-muted">{t.barisHint}</p>
      <div className="overflow-hidden rounded-2xl bg-card shadow-sm">
        <div className="relative border-b border-line p-2">
          <Search className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted" aria-hidden />
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t.bariFilter} aria-label={t.bariFilter}
            className="font-voter h-11 w-full rounded-xl bg-page pr-3 pl-10 text-[16px] outline-none focus:bg-card focus:ring-2 focus:ring-brand" />
        </div>
        {!baris && <p className="flex items-center justify-center gap-2 p-4 text-muted"><Loader2 className="size-5 animate-spin" aria-hidden /> {t.loading}</p>}
        {baris && shown.length === 0 && <p className="p-4 text-center text-muted">{t.noBari}</p>}
        {shown.map((b) => <Row key={b.key} title={b.label} count={n(count(b))} onClick={() => onPick(b.key)} />)}
        {baris && !filter.trim() && list.length > 8 && (
          <button type="button" onClick={() => setAll((a) => !a)} className="h-12 w-full border-t border-line font-bold text-brand active:bg-page">
            {all ? t.fewerBaris : fill(t.allBaris, { n: n(list.length) })}
          </button>
        )}
      </div>
      <p className="mt-1 px-1 text-[13px] text-muted">{t.bariNote}</p>
    </section>
  );
}

/** One box for everything: ward numbers and area names/numbers are suggested as you type; names are searched on Enter. */
function SearchBox({ t, n, areas, place, scopeName, go }: {
  t: T; n: (v: number | string) => string; areas: ListArea[]; place: Place; scopeName: string; go: (p: Place) => void;
}) {
  const [text, setText] = useState("");
  const q = text.trim();
  const suggestions = useMemo(() => {
    if (!q) return [];
    const digits = asciiDigits(q).replace(/\s+/g, "");
    const out: { label: string; sub: string; to: Place }[] = [];
    if (/^\d$/.test(digits) && Number(digits) >= 1) out.push({ label: `${t.ward} ${n(digits)}`, sub: "", to: { ward: Number(digits), g: place.g } });
    const k = nameKey(q);
    for (const a of areas) {
      const byCode = /^\d{2,4}$/.test(digits) && a.code.includes(digits);
      const byName = !/^\d+$/.test(digits) && (a.name.includes(q) || (k.length > 1 && nameKey(a.name).includes(k)));
      if (byCode || byName) out.push({ label: a.name, sub: `${t.ward} ${n(a.ward)} · ${t.area} ${n(a.code)}`, to: { ward: a.ward, area: a.code, g: place.g } });
    }
    return out.slice(0, 6);
  }, [q, areas, place.g, t, n]);
  const isNumber = /^\d+$/.test(asciiDigits(q).replace(/\s+/g, ""));

  function searchName(e?: React.FormEvent) {
    e?.preventDefault();
    if (!q || isNumber) { if (suggestions[0]) { go(suggestions[0].to); setText(""); } return; }
    go({ ward: place.ward ?? (place.area ? areas.find((a) => a.code === place.area)?.ward : undefined), area: place.area, g: place.g, q }); // from a bari: search its whole area (totals then match)
    setText("");
    (document.activeElement as HTMLElement | null)?.blur();
  }

  return (
    <form onSubmit={searchName} className="relative" role="search">
      <Search className="pointer-events-none absolute top-6.5 left-3.5 size-5 -translate-y-1/2 text-muted" aria-hidden />
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t.searchPlaceholder} aria-label={t.searchPlaceholder}
        enterKeyHint="search" data-testid="voter-search"
        className="font-voter h-13 w-full rounded-2xl bg-card pr-11 pl-11 text-[17px] shadow-sm outline-none focus:ring-2 focus:ring-brand" />
      {text && (
        <button type="button" onClick={() => setText("")} aria-label={t.clearSearch} className="absolute top-0 right-0 flex h-13 w-11 items-center justify-center text-muted">
          <X className="size-5" aria-hidden />
        </button>
      )}
      {q && (
        <div className="mt-1 overflow-hidden rounded-2xl bg-card shadow-md ring-1 ring-line" data-testid="suggestions">
          {suggestions.map((s) => (
            <button key={s.label + s.sub} type="button" onClick={() => { go(s.to); setText(""); }}
              className="flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left active:bg-page">
              <MapPin className="size-5 shrink-0 text-brand" aria-hidden />
              <span className="min-w-0 flex-1"><span className="font-voter block font-bold">{s.label}</span>{s.sub && <span className="block text-[13px] text-muted">{s.sub}</span>}</span>
            </button>
          ))}
          {!isNumber && (
            <button type="submit" className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-page" data-testid="search-name">
              <Search className="size-5 shrink-0 text-brand" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="font-voter block font-bold">{fill(t.searchName, { q })}</span>
                <span className="block text-[13px] text-muted">{fill(t.searchIn, { place: scopeName })}</span>
              </span>
            </button>
          )}
        </div>
      )}
    </form>
  );
}
