"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon } from "../editor/kit";
import { FindResults, scopeNames } from "./find-results";
import { Pick } from "./pick";
import { useAddress } from "./search";

type State = {
  text: string;
  setText: (text: string) => void;
  scope: string;
  setScope: (scope: string) => void;
  /** What this screen searches by itself. */ own: string;
  types: string[];
  onEnter: (open: (() => void) | null) => void;
  enter: () => void;
};
const Context = createContext<State | null>(null);

/** For a screen that answers the search itself: the words typed in the top bar, and what Enter should open. */
export function useSearch() {
  const state = useContext(Context)!;
  const here = state.scope === state.own;
  return { text: here ? state.text : "", setText: state.setText, onEnter: state.onEnter };
}

export function SearchProvider({ own, types, children }: { own: string; types: string[]; children: ReactNode }) {
  const query = useSearchParams();
  const first = query.get("in") === "all" ? "" : types.includes(query.get("in") ?? "") ? query.get("in")! : own;
  const [text, setText] = useState(query.get("q") ?? "");
  const [scope, setScope] = useState(first);
  const open = useRef<(() => void) | null>(null);
  const onEnter = useCallback((next: (() => void) | null) => {
    open.current = next;
  }, []);
  const enter = useCallback(() => open.current?.(), []);
  useAddress({ q: text, in: scope === own ? "" : scope || "all" });
  const state = useMemo(() => ({ text, setText, scope, setScope, own, types, onEnter, enter }), [text, scope, own, types, onEnter, enter]);
  return <Context.Provider value={state}>{children}</Context.Provider>;
}

/** The only search box. It looks in the screen you are on, and its menu widens it to everything. */
export function SearchField() {
  const { text, setText, scope, setScope, types, enter } = useContext(Context)!;
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const command = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
      if (!command && (event.key !== "/" || event.metaKey || event.ctrlKey || (event.target as Element).closest("input, textarea, select"))) return;
      event.preventDefault();
      box.current?.focus();
      box.current?.select();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  return (
    <div
      role="search"
      className="squircle flex min-h-10 min-w-0 flex-1 items-center rounded-xl border border-black/15 bg-white pl-3 transition-colors focus-within:border-azure focus-within:ring-3 focus-within:ring-azure/20 hover:border-black/40 max-md:min-h-11"
    >
      <Icon name="search" className="size-4 shrink-0 text-slate" />
      <input
        ref={box}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        role="searchbox"
        autoComplete="off"
        aria-label={scope ? `Search ${scopeNames[scope]}` : "Search everything"}
        placeholder="Search"
        maxLength={100}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setText("");
          if (event.key === "Enter") {
            // Otherwise the same key press would also press the button that gets the focus next.
            event.preventDefault();
            enter();
          }
        }}
        className="min-h-9 min-w-0 flex-1 bg-transparent px-2.5 text-base outline-none! placeholder:text-slate md:text-sm"
      />
      {text && (
        <button
          type="button"
          aria-label="Empty the search"
          onClick={() => {
            setText("");
            box.current?.focus();
          }}
          className="squircle grid size-8 shrink-0 place-items-center rounded-lg text-slate transition-colors hover:bg-black/6 hover:text-black"
        >
          <Icon name="close" className="size-3.5" />
        </button>
      )}
      <span className="shrink-0 border-l border-hairline">
        <Pick bare label="Search in" value={scope} options={[{ value: "", label: "Everything" }, ...types.map((type) => ({ value: type, label: scopeNames[type] }))]} onChange={setScope} />
      </span>
    </div>
  );
}

/** Shows the results in place of the screen, unless the screen is doing the searching. Nothing on it is lost meanwhile. */
export function SearchArea({ children }: { children: ReactNode }) {
  const { text, setText, scope, setScope, own, onEnter } = useContext(Context)!;
  const router = useRouter();
  const path = usePathname();
  const words = text.trim();
  const on = scope !== own ? Boolean(words || scope) : Boolean(words) && !own;
  return (
    <>
      <div hidden={on}>{children}</div>
      {on && (
        <FindResults
          key={path}
          text={words}
          type={scope}
          onType={setScope}
          onEnter={onEnter}
          onOpen={(href) => router.push(href)}
          onClear={() => {
            setText("");
            setScope(own);
          }}
        />
      )}
    </>
  );
}
