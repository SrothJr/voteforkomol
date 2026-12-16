"use client";

import clsx from "clsx";

/** One bar per day (oldest → newest), tap a bar to select it. Single series in the brand green; max value on a dashed top line. */
export function DayBars({ values, labels, selected, onSelect, maxLabel, firstLabel, lastLabel, title, testId }: {
  values: number[]; labels: string[]; selected: number; onSelect: (i: number) => void;
  maxLabel: (max: number) => string; firstLabel: string; lastLabel: string; title: string; testId?: string;
}) {
  const max = Math.max(1, ...values);
  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-1 text-[12px] text-muted">
        <span className="h-px flex-1 border-t border-dashed border-line" /> {maxLabel(max)}
      </div>
      <div className="flex h-32 items-end gap-[2px] pt-5 pr-6" role="group" aria-label={title}>
        {values.map((v, i) => (
          <button key={i} type="button" onClick={() => onSelect(i)} aria-pressed={i === selected}
            aria-label={`${labels[i]}: ${v}`} data-testid={testId}
            className="group flex h-full min-w-0 flex-1 items-end rounded-t-[4px] focus-visible:outline-2 focus-visible:outline-brand">
            <span className={clsx("block w-full rounded-t-[4px] transition-colors",
              v === 0 ? (i === selected ? "h-[3px] rounded-[2px] bg-brand-dark" : "h-[3px] rounded-[2px] bg-line")
                : i === selected ? "bg-brand-dark" : "bg-brand/55 group-active:bg-brand")}
              style={v ? { height: `${Math.max(4, (v / max) * 100)}%` } : undefined} />
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between pr-6 text-[12px] text-muted">
        <span>{firstLabel}</span><span>{lastLabel}</span>
      </div>
    </div>
  );
}
