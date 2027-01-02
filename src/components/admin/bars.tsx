"use client";

import { useState } from "react";

type Bar = { label: string; n: number; views: number };

/** Visitors over time. Hover, tap, or use the arrow keys to read one bar; the same numbers are in the table below. */
export function VisitorBars({ bars }: { bars: Bar[] }) {
  const [picked, setPicked] = useState<number | null>(null);
  const most = Math.max(...bars.map((bar) => bar.n), 0);
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2500, 5000, 10000].find((size) => size * 4 >= most) ?? Math.ceil(most / 4);
  const top = step * Math.max(1, Math.ceil(most / step));
  const lines = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const shown = picked === null ? null : bars[picked];

  return (
    <figure>
      <figcaption aria-live="polite" className="mb-3 min-h-6 text-sm text-slate">
        {shown ? `${shown.label}: ${shown.n} ${shown.n === 1 ? "visitor" : "visitors"}, ${shown.views} page ${shown.views === 1 ? "view" : "views"}` : "Choose a bar to see its numbers."}
      </figcaption>
      <div className="relative h-40 pl-9">
        {lines.map((line) => (
          <div key={line} aria-hidden className={`absolute right-0 left-9 border-t ${line ? "border-hairline" : "border-black/50"}`} style={{ bottom: `${(line / top) * 100}%` }}>
            <span className="absolute right-full -translate-y-1/2 pr-2 font-sans text-xs text-slate tabular-nums">{line}</span>
          </div>
        ))}
        <div
          role="group"
          aria-label="Visitors over time"
          className="relative flex h-full"
          onPointerLeave={() => setPicked(null)}
          onKeyDown={(event) => {
            const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
            const next = event.currentTarget.children[(picked ?? 0) + (move ?? 0)] as HTMLElement | undefined;
            if (move && next) {
              event.preventDefault();
              next.focus();
            }
          }}
        >
          {bars.map((bar, i) => (
            <button
              key={bar.label}
              type="button"
              tabIndex={i === (picked ?? 0) ? 0 : -1}
              aria-label={`${bar.label}: ${bar.n} visitors, ${bar.views} page views`}
              onPointerEnter={() => setPicked(i)}
              onClick={() => setPicked(i)}
              onFocus={() => setPicked(i)}
              className="flex h-full min-w-0 flex-1 items-end justify-center px-px"
            >
              <span className={`w-full max-w-8 rounded-t-sm transition-colors ${i === picked ? "bg-black" : "bg-royal dark:bg-azure"}`} style={{ height: `${(bar.n / top) * 100}%` }} />
            </button>
          ))}
        </div>
      </div>
      <div aria-hidden className="mt-2 flex justify-between pl-9 text-xs text-slate">
        <span>{bars[0]?.label}</span>
        <span>{bars.at(-1)?.label}</span>
      </div>
      <details className="mt-2 text-sm">
        <summary className="min-h-9 cursor-pointer underline-offset-4 hover:underline">Show as a table</summary>
        <table className="mt-2 w-full max-w-120 text-left tabular-nums">
          <thead>
            <tr className="border-b border-black/50 font-sans">
              <th className="py-2 font-medium">Period</th>
              <th className="py-2 text-right font-medium">Visitors</th>
              <th className="py-2 text-right font-medium">Page views</th>
            </tr>
          </thead>
          <tbody>
            {bars.map((bar) => (
              <tr key={bar.label} className="border-b border-hairline">
                <td className="py-1.5">{bar.label}</td>
                <td className="py-1.5 text-right">{bar.n}</td>
                <td className="py-1.5 text-right">{bar.views}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
