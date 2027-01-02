"use client";

import { useEffect, useRef, useState } from "react";
import { pieces } from "@/lib/search";
import { Icon } from "../editor/kit";
import { Pick, type Option } from "./pick";

/** The search bar at the top of a tab. Escape empties it, Enter opens the first result. */
export function SearchBar({ label, value, onChange, onEnter, busy, className = "" }: { label: string; value: string; onChange: (value: string) => void; onEnter?: () => void; busy?: boolean; className?: string }) {
  const box = useRef<HTMLInputElement>(null);
  return (
    <label
      className={`squircle flex min-h-11 items-center gap-2.5 rounded-xl border border-black/20 bg-white pr-1 pl-3.5 transition-colors hover:border-black/50 focus-within:border-azure focus-within:ring-3 focus-within:ring-azure/20 ${className}`}
    >
      <Icon name="search" className={`size-4 shrink-0 ${busy ? "text-azure" : "text-slate"}`} />
      <input
        ref={box}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        role="searchbox"
        autoComplete="off"
        aria-label={label}
        placeholder={label}
        maxLength={100}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value) {
            event.stopPropagation();
            onChange("");
          }
          if (event.key === "Enter") {
            // Otherwise the same key press would also press the button that gets the focus next.
            event.preventDefault();
            onEnter?.();
          }
        }}
        className="min-h-10 min-w-0 flex-1 bg-transparent text-base outline-none! placeholder:text-slate md:text-sm"
      />
      {value && (
        <button
          type="button"
          aria-label="Empty the search"
          onClick={() => {
            onChange("");
            box.current?.focus();
          }}
          className="squircle grid size-9 shrink-0 place-items-center rounded-lg text-slate transition-colors hover:bg-black/6 hover:text-black"
        >
          <Icon name="close" className="size-3.5" />
        </button>
      )}
    </label>
  );
}

/** A filter that names itself: it reads "Any status" until something is chosen, then turns blue. The first option means no filter. */
export const Filter = (props: { label: string; value: string; options: Option[]; onChange: (value: string) => void }) => <Pick {...props} chip />;

export function Marked({ text, search }: { text: string; search: string }) {
  if (!search.trim()) return text;
  return pieces(text, search).map((piece, i) =>
    piece.hit ? (
      <mark key={i} className="rounded-xs bg-gold/35 text-inherit">
        {piece.text}
      </mark>
    ) : (
      piece.text
    ),
  );
}

export function NoMatch({ text, onClear }: { text: string; onClear: () => void }) {
  return (
    <div className="squircle rounded-2xl border border-dashed border-black/25 px-5 py-12 text-center">
      <p className="mx-auto max-w-sm text-slate">{text}</p>
      <button type="button" onClick={onClear} className="squircle mt-3 min-h-10 rounded-xl px-4 text-sm font-medium text-azure transition-colors hover:bg-azure/8">
        Clear the search and filters
      </button>
    </div>
  );
}

/** Keeps the search in the address, so coming back from a page brings you to the same list. */
export function useAddress(values: Record<string, string>) {
  const text = JSON.stringify(values);
  useEffect(() => {
    const timer = setTimeout(() => {
      const url = new URL(location.href);
      for (const [key, value] of Object.entries(JSON.parse(text) as Record<string, string>)) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      if (url.href !== location.href) history.replaceState(null, "", url);
    }, 250);
    return () => clearTimeout(timer);
  }, [text]);
}

/** Asks the server a moment after typing stops. The last results stay until the new ones arrive. */
export function useFind<T>(ask: (...words: string[]) => Promise<T>, words: string[], on: boolean) {
  const key = JSON.stringify(words);
  const [answer, setAnswer] = useState<{ key: string; list?: T; failed?: boolean }>({ key: "" });
  useEffect(() => {
    if (!on) return;
    let old = false;
    const timer = setTimeout(async () => {
      const next = await ask(...(JSON.parse(key) as string[])).then(
        (list) => ({ key, list }),
        () => ({ key, failed: true }),
      );
      if (!old) setAnswer(next);
    }, 180);
    return () => {
      old = true;
      clearTimeout(timer);
    };
  }, [ask, key, on]);
  return { list: answer.list, failed: Boolean(answer.failed), busy: on && answer.key !== key };
}
