"use client";

import { useEffect, useState } from "react";
import { pieces } from "@/lib/search";
import { Pick, type Option } from "./pick";

/** A filter that names itself: it reads "Any status" until something is chosen, then turns blue. The first option means no filter. */
export const Filter = (props: { label: string; value: string; options: Option[]; onChange: (value: string) => void }) => <Pick {...props} chip />;

export function Marked({ text, search }: { text: string; search: string }) {
  if (!search.trim()) return text;
  return pieces(text, search).map((piece, i) =>
    piece.hit ? (
      <mark key={i} className="rounded-xs bg-gold/35 text-inherit dark:bg-gold dark:text-coal">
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
    let written = false;
    const write = () => {
      if (written) return;
      written = true;
      const url = new URL(location.href);
      for (const [key, value] of Object.entries(JSON.parse(text) as Record<string, string>)) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      if (url.href !== location.href) history.replaceState(null, "", url);
    };
    const timer = setTimeout(write, 250);
    // Writing while another page is on its way would cancel that, so it happens just before someone leaves.
    const leaving = (event: Event) => (event instanceof KeyboardEvent ? event.key === "Enter" : (event.target as Element).closest?.("a")) && write();
    addEventListener("click", leaving, true);
    addEventListener("keydown", leaving, true);
    return () => {
      clearTimeout(timer);
      removeEventListener("click", leaving, true);
      removeEventListener("keydown", leaving, true);
    };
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
