"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { BariSheet } from "./bari-sheet";
import { fill, getJson } from "./client";
import { VoterCard, type CardProps } from "./voter-card";
import type { BariResponse, Gender, ListVoter, PageResponse } from "./types";

/** One area's male or female list; a ward or "both" view walks several of these in order. */
export type Segment = { area: string; gender: Gender; total: number };

function LoadMore({ left, busy, error, onMore, c }: { left: number; busy: boolean; error: string; onMore: () => void; c: CardProps }) {
  const err = error && ((c.t.errors as Record<string, string>)[error] ?? c.t.errors.generic);
  return (
    <div className="space-y-2">
      {err && <p className="rounded-xl bg-[#fdecea] p-3 text-center font-semibold text-[#b3261e]" role="alert">{err}</p>}
      <button type="button" onClick={onMore} disabled={busy} data-testid="load-more"
        className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-card text-[17px] font-bold text-brand shadow-sm ring-1 ring-line active:bg-page disabled:opacity-70">
        {busy ? <><Loader2 className="size-5 animate-spin" aria-hidden /> {c.t.loading}</>
          : err ? c.t.retry : fill(c.t.loadMore, { n: c.n(left) })}
      </button>
    </div>
  );
}

/** Loads the next page by itself when the "more" button comes near the screen (the button stays as a fallback). */
function useAutoLoad(onMore: () => void, active: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !active) return;
    const io = new IntersectionObserver((e) => { if (e[0]?.isIntersecting) onMore(); }, { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [onMore, active]);
  return ref;
}

/** Small heading where the list moves to another area or from the male to the female list. */
function GroupHead({ v, c }: { v: ListVoter; c: CardProps }) {
  const area = c.areaOf(v.areaCode);
  return (
    <h3 className="px-1 pt-2 text-[15px] font-bold text-muted">
      {area ? `${area.name} (${c.n(area.code)})` : c.n(v.areaCode)} — {v.gender === "male" ? c.t.male : c.t.female}
    </h3>
  );
}

/** Cards of one or more area lists, 20 per request, in EC order. Remount (key) when the place or gender changes. */
export function SegmentCards({ segments, c }: { segments: Segment[]; c: CardProps }) {
  const [list, setList] = useState<ListVoter[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pos = useRef({ seg: 0, after: 0, busy: false });
  const [done, setDone] = useState(segments.length === 0);
  const total = segments.reduce((s, x) => s + x.total, 0);

  const more = useCallback(async () => {
    const at = pos.current;
    if (at.busy || at.seg >= segments.length) return;
    at.busy = true; setBusy(true); setError("");
    const s = segments[at.seg];
    const got = await getJson<PageResponse>(`/api/voter-list/voters?area=${s.area}&gender=${s.gender}&after=${at.after}`);
    at.busy = false; setBusy(false);
    if (!got.ok) { setError(got.error); return; }
    const page = got.data.voters;
    if (page.length) at.after = page[page.length - 1].serial;
    if (!got.data.more) { at.seg++; at.after = 0; }
    setList((l) => [...l, ...page]);
    if (at.seg >= segments.length) setDone(true);
  }, [segments]);

  const sentinel = useAutoLoad(more, !done && !error);
  useEffect(() => { void more(); }, [more]);

  if (total === 0) return <p className="rounded-2xl bg-card p-4 text-center text-muted shadow-sm">{c.t.nobody}</p>;
  return (
    <div className="space-y-3" data-testid="card-list">
      <p className="px-1 text-[14px] text-muted">{fill(c.t.shown, { shown: c.n(list.length), total: c.n(total) })}</p>
      {list.map((v, i) => {
        const prev = list[i - 1];
        const head = !prev || prev.areaCode !== v.areaCode || prev.gender !== v.gender;
        return (
          <Fragment key={v.voterNo}>
            {head && <GroupHead v={v} c={c} />}
            <VoterCard v={v} {...c} />
          </Fragment>
        );
      })}
      {!done && <div ref={sentinel}><LoadMore left={Math.max(0, total - list.length)} busy={busy} error={error} onMore={more} c={c} /></div>}
    </div>
  );
}

/** Everybody of one bari: one request, shown 20 at a time. */
export function BariCards({ area, bari, gender, c, onLoaded }: {
  area: string; bari: string; gender: Gender | null; c: CardProps; onLoaded: (b: BariResponse) => void;
}) {
  const [data, setData] = useState<BariResponse | null>(null);
  const [error, setError] = useState("");
  const [shown, setShown] = useState(20);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stale = false;
    (async () => {
      const got = await getJson<BariResponse>(`/api/voter-list/bari?area=${area}&key=${encodeURIComponent(bari)}${gender ? `&gender=${gender}` : ""}`);
      if (stale) return;
      if (!got.ok) { setError(got.error); return; }
      setError(""); setData(got.data); onLoaded(got.data);
    })();
    return () => { stale = true; };
  }, [area, bari, gender, attempt, onLoaded]);

  const showMore = useCallback(() => setShown((s) => s + 20), []);
  const left = data ? data.voters.length - shown : 0;
  const sentinel = useAutoLoad(showMore, left > 0);

  if (!data) {
    return error
      ? <LoadMore left={0} busy={false} error={error} onMore={() => setAttempt((a) => a + 1)} c={c} />
      : <p className="flex items-center justify-center gap-2 p-4 text-muted"><Loader2 className="size-5 animate-spin" aria-hidden /> {c.t.loading}</p>;
  }
  if (data.voters.length === 0) return <p className="rounded-2xl bg-card p-4 text-center text-muted shadow-sm">{c.t.nobody}</p>;
  return (
    <div className="space-y-3" data-testid="card-list">
      <BariSheet area={area} bari={bari} loaded={gender ? null : data} c={c} />
      <p className="px-1 text-[14px] text-muted">{fill(c.t.shown, { shown: c.n(Math.min(shown, data.voters.length)), total: c.n(data.voters.length) })}</p>
      {data.voters.slice(0, shown).map((v) => <VoterCard key={v.voterNo} v={v} {...c} />)}
      {left > 0 && <div ref={sentinel}><LoadMore left={left} busy={false} error="" onMore={showMore} c={c} /></div>}
    </div>
  );
}

/** Name search results (one request, up to 30). */
export function SearchCards({ q, scope, gender, c }: { q: string; scope: { ward?: number; area?: string }; gender: Gender | null; c: CardProps }) {
  const [data, setData] = useState<PageResponse | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stale = false;
    (async () => {
      const qs = new URLSearchParams({ q });
      if (scope.area) qs.set("area", scope.area); else if (scope.ward) qs.set("ward", String(scope.ward));
      if (gender) qs.set("gender", gender);
      const got = await getJson<PageResponse>(`/api/voter-list/search?${qs}`);
      if (stale) return;
      if (!got.ok) { setError(got.error); return; }
      setError(""); setData(got.data);
    })();
    return () => { stale = true; };
  }, [q, scope.area, scope.ward, gender, attempt]);

  if (error) {
    if (error === "too_short") return <p className="rounded-2xl bg-card p-4 text-center font-semibold shadow-sm">{c.t.errors.too_short}</p>;
    return <LoadMore left={0} busy={false} error={error} onMore={() => setAttempt((a) => a + 1)} c={c} />;
  }
  if (!data) return <p className="flex items-center justify-center gap-2 p-4 text-muted"><Loader2 className="size-5 animate-spin" aria-hidden /> {c.t.loading}</p>;
  if (data.voters.length === 0) return <p className="rounded-2xl bg-card p-4 text-center font-semibold shadow-sm" data-testid="no-results">{c.t.noResults}</p>;
  return (
    <div className="space-y-3" data-testid="card-list">
      {data.voters.map((v) => <VoterCard key={v.voterNo} v={v} {...c} />)}
      {data.more && <p className="rounded-xl bg-gold-soft p-3 text-center text-[15px] font-semibold">{c.t.resultsMore}</p>}
    </div>
  );
}
