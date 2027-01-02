"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { clock } from "@/lib/dates";
import { Icon } from "../editor/kit";

/** A small surface beside what opened it. It sits above everything, including side panels, and stays on the screen. */
export function Floating({
  anchor,
  onClose,
  label,
  role = "dialog",
  id,
  wide,
  children,
}: {
  anchor: RefObject<HTMLElement | null>;
  onClose: (escaped: boolean) => void;
  label?: string;
  role?: string;
  id?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useLayoutEffect(() => {
    const element = box.current!;
    const target = anchor.current!;
    element.showPopover();
    function place() {
      const at = target.getBoundingClientRect();
      const width = Math.min(innerWidth - 16, Math.max(at.width, wide ? 352 : 180));
      element.style[wide ? "width" : "minWidth"] = `${width}px`;
      const below = innerHeight - at.bottom - 12;
      const above = at.top - 12;
      const up = below < Math.min(element.scrollHeight, 300) && above > below;
      element.style.maxHeight = `${Math.min(wide ? 520 : 320, up ? above : below)}px`;
      element.style.left = `${Math.max(8, Math.min(at.left, innerWidth - element.offsetWidth - 8))}px`;
      element.style.top = up ? `${at.top - element.offsetHeight - 6}px` : `${at.bottom + 6}px`;
      element.style.transformOrigin = up ? "bottom left" : "top left";
    }
    place();
    // It can only take focus once it is on the screen.
    element.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true });
    const size = new ResizeObserver(place);
    size.observe(element);
    const down = (event: PointerEvent) => !element.contains(event.target as Node) && !target.contains(event.target as Node) && close.current(false);
    addEventListener("pointerdown", down, true);
    addEventListener("scroll", place, true);
    addEventListener("resize", place);
    return () => {
      size.disconnect();
      removeEventListener("pointerdown", down, true);
      removeEventListener("scroll", place, true);
      removeEventListener("resize", place);
    };
  }, [anchor, wide]);

  return (
    <div
      ref={box}
      popover="manual"
      id={id}
      role={role}
      aria-label={label}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        onClose(true);
        anchor.current?.focus();
      }}
      className="pill-in squircle fixed inset-auto m-0 overflow-y-auto overscroll-contain rounded-2xl border-0 bg-lift p-1.5 font-sans text-sm text-black shadow-panel"
    >
      {children}
    </div>
  );
}

export type Option = { value: string; label: string; note?: string; dot?: string; /** How many things this choice would show. */ count?: number };

type Props = {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  placeholder?: string;
  /** Adds a box to type in, for long lists. */
  search?: boolean;
  /** Turns typed text into a value that isn't in the list, or "" when it can't. */
  make?: (text: string) => string;
  makeLabel?: (value: string) => string;
  /** What the button shows for a value outside the list. */
  show?: (value: string) => string;
  /** What to type when nothing matches. */
  help?: string;
  disabled?: boolean;
  /** Smaller, for a row of filters. The first option means no filter. */
  chip?: boolean;
  /** No box of its own, for inside another one. */
  bare?: boolean;
};

/** One choice from a list: a dropdown, or a combobox once `search` is on. Arrow keys, Enter, Escape and typing all work. */
export function Pick({ label, value, options, onChange, placeholder = "Choose", search, make, makeLabel, show, help, disabled, chip, bare }: Props) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [at, setAt] = useState(0);
  const fresh = useRef(true);
  const typed = useRef({ text: "", time: 0 });

  const words = text.trim().toLowerCase();
  const found = words ? options.filter((option) => `${option.label} ${option.note ?? ""}`.toLowerCase().includes(words)) : options;
  const made = make && words && !options.some((option) => option.label.toLowerCase() === words) ? make(text.trim()) : "";
  // "9am" finds 9:00am in the list even though the words differ.
  const same = options.find((option) => option.value === made && !found.includes(option));
  const own = made && !options.some((option) => option.value === made) ? { value: made, label: makeLabel ? makeLabel(made) : `Use “${made}”` } : same;
  const list: Option[] = own ? [...found, own] : found;
  const current = options.find((option) => option.value === value);

  function toggle(next: boolean) {
    setText("");
    setAt(
      Math.max(
        0,
        options.findIndex((option) => option.value === value),
      ),
    );
    setOpen(next);
  }
  function choose(option?: Option) {
    if (!option) return;
    setOpen(false);
    button.current?.focus();
    if (option.value === value) return;
    onChange(option.value);
    // Lets a surrounding form know that something changed.
    button.current?.dispatchEvent(new Event("input", { bubbles: true }));
  }
  useEffect(() => {
    // Opens with the current choice in the middle, then only moves as far as the arrow keys need.
    if (open) document.getElementById(`${id}-${at}`)?.scrollIntoView({ block: fresh.current ? "center" : "nearest" });
    fresh.current = !open;
  }, [open, at, id]);

  function keys(event: KeyboardEvent) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        toggle(true);
      }
      return;
    }
    const last = list.length - 1;
    const to = { ArrowDown: Math.min(last, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: last }[event.key];
    if (to !== undefined && !(search && (event.key === "Home" || event.key === "End"))) {
      event.preventDefault();
      setAt(to);
    } else if (event.key === "Enter" || (event.key === " " && !search)) {
      event.preventDefault();
      choose(list[at]);
    } else if (event.key === "Tab") setOpen(false);
    else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      button.current?.focus();
    } else if (!search && event.key.length === 1) {
      // Typing a letter jumps to the option that starts with it.
      const now = event.timeStamp;
      typed.current = { text: (now - typed.current.time < 700 ? typed.current.text : "") + event.key.toLowerCase(), time: now };
      const hit = list.findIndex((option) => option.label.toLowerCase().startsWith(typed.current.text));
      if (hit >= 0) setAt(hit);
    }
  }

  const shown = current?.label ?? (value ? (show?.(value) ?? value) : "");
  return (
    <span className="block">
      <button
        ref={button}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open && !search ? `${id}-${at}` : undefined}
        aria-label={`${label}: ${shown || placeholder}`}
        disabled={disabled}
        onClick={() => toggle(!open)}
        onKeyDown={keys}
        className={
          bare
            ? "flex min-h-9 items-center gap-1.5 pr-2.5 pl-3 text-sm whitespace-nowrap text-slate transition-colors hover:text-black aria-expanded:text-black"
            : chip
              ? `squircle flex min-h-11 w-full items-center gap-2 rounded-xl border px-3 text-left text-sm whitespace-nowrap transition-colors aria-expanded:border-azure aria-expanded:ring-3 aria-expanded:ring-azure/20 ${value ? "border-azure bg-azure/8 font-medium text-azure" : "border-black/20 bg-white text-black hover:border-black/50"}`
              : "squircle flex min-h-11 w-full items-center gap-2 rounded-xl border border-black/30 bg-white px-3.5 text-left text-base text-black transition-colors hover:border-black/60 disabled:bg-black/4 disabled:text-slate aria-expanded:border-azure aria-expanded:ring-3 aria-expanded:ring-azure/20"
        }
      >
        {current?.dot && <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${current.dot}`} />}
        <span className={`min-w-0 truncate flex-1 ${shown ? "" : "text-slate"}`}>{shown || placeholder}</span>
        <Icon name="down" className={`size-4 transition-transform duration-150 ${chip && value ? "" : "text-slate"} ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <Floating anchor={button} onClose={() => setOpen(false)} role="presentation">
          {search && (
            <label className="sticky -top-1.5 z-10 -mx-1.5 -mt-1.5 mb-1 flex min-h-11 items-center gap-2 border-b border-hairline bg-lift px-4">
              <Icon name="search" className="size-4 text-slate" />
              <input
                data-first
                role="combobox"
                aria-expanded
                aria-controls={`${id}-list`}
                aria-activedescendant={`${id}-${at}`}
                aria-label={`Search ${label.toLowerCase()}`}
                placeholder={make ? "Search, or type your own" : "Search"}
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  setAt(0);
                }}
                onKeyDown={keys}
                className="min-w-0 flex-1 bg-transparent text-base outline-none! placeholder:text-slate md:text-sm"
              />
            </label>
          )}
          <ul id={`${id}-list`} role="listbox" aria-label={label}>
            {list.map((option, i) => (
              <li
                key={option.value}
                id={`${id}-${i}`}
                role="option"
                aria-selected={option.value === value}
                onPointerMove={() => at !== i && setAt(i)}
                onClick={() => choose(option)}
                className={`squircle flex min-h-10 cursor-pointer items-center gap-2.5 rounded-xl px-3 py-1.5 active:bg-azure/15 ${i === at ? "bg-black/5" : ""} ${option.value === value ? "font-medium" : ""}`}
              >
                {option.dot && <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${option.dot}`} />}
                <span className="min-w-0 flex-1">
                  {option.label}
                  {option.note && <span className="block text-xs font-normal text-slate">{option.note}</span>}
                </span>
                {option.count !== undefined && <span className="text-xs text-slate tabular-nums">{option.count}</span>}
                {option.value === value && <Icon name="check" className="size-4 text-azure" />}
              </li>
            ))}
            {list.length === 0 && <li className="px-3 py-3 text-slate">{help ?? "Nothing matches that."}</li>}
          </ul>
        </Floating>
      )}
    </span>
  );
}

const pad = (number: number) => String(number).padStart(2, "0");
const halfHours = Array.from({ length: 35 }, (_, i) => `${pad(Math.floor(i / 2) + 6)}:${i % 2 ? "30" : "00"}`);

/** Reads "3pm", "3:15 pm", "15:15" or "3". Afternoon is assumed for 1 to 6, when clubs meet. */
export function readTime(text: string) {
  const match = /^(\d{1,2})(?:[:.]?(\d{2}))?\s*([ap])?\.?m?\.?$/i.exec(text.trim());
  if (!match) return "";
  let hour = Number(match[1]);
  const minute = Number(match[2] ?? 0);
  const half = match[3]?.toLowerCase();
  if (half === "p" && hour < 12) hour += 12;
  if (half === "a" && hour === 12) hour = 0;
  if (!half && hour > 0 && hour < 7) hour += 12;
  return hour < 24 && minute < 60 ? `${pad(hour)}:${pad(minute)}` : "";
}

export function TimePick({
  optional,
  after = "",
  ...props
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  /** Offers "No time". */ optional?: boolean;
  /** Leaves out this time and everything before it. */ after?: string;
}) {
  return (
    <Pick
      {...props}
      search
      placeholder="No time"
      options={[...(optional ? [{ value: "", label: "No time" }] : []), ...halfHours.filter((time) => time > after).map((time) => ({ value: time, label: clock(time) }))]}
      make={(text) => (readTime(text) > after ? readTime(text) : "")}
      makeLabel={clock}
      show={clock}
      help="Type a time, such as 3:15pm."
    />
  );
}

export function Switch({ label, text, value, onChange, disabled }: { label: string; text: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      disabled={disabled}
      onClick={() => onChange(!value)}
      className="group flex min-h-14 w-full items-center justify-between gap-6 px-5 py-2.5 text-left transition-colors hover:bg-black/2 disabled:opacity-60"
    >
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-sm text-slate">{text}</span>
      </span>
      <span className="h-7 w-12 shrink-0 rounded-full bg-black/20 p-0.5 transition-colors duration-200 group-hover:bg-black/30 group-aria-checked:bg-azure">
        <span className="block size-6 rounded-full bg-snow shadow-sm transition-transform duration-200 ease-out-strong group-active:scale-90 group-aria-checked:translate-x-5" />
      </span>
    </button>
  );
}

/** Short words kept as tags. Type one and press Enter; Backspace in the empty box removes the last. */
export function Tags({ label, values, onChange, disabled }: { label: string; values: string[]; onChange: (values: string[]) => void; disabled?: boolean }) {
  const [text, setText] = useState("");
  function add() {
    const word = text.trim();
    setText("");
    if (word && !values.some((value) => value.toLowerCase() === word.toLowerCase())) onChange([...values, word]);
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {values.map((value) => (
        <span key={value} className="pill-in flex min-h-9 items-center rounded-full bg-field pl-3.5 text-sm last-of-type:mr-1">
          {value}
          {disabled ? (
            <span className="w-3.5" />
          ) : (
            <button
              type="button"
              aria-label={`Remove ${value}`}
              onClick={() => onChange(values.filter((item) => item !== value))}
              className="grid size-9 place-items-center rounded-full text-slate transition-colors hover:bg-black/8 hover:text-black"
            >
              <Icon name="close" className="size-3.5" />
            </button>
          )}
        </span>
      ))}
      {!disabled && (
        <input
          aria-label={`Add to ${label}`}
          placeholder="Add a topic"
          value={text}
          maxLength={80}
          onChange={(event) => setText(event.target.value)}
          onBlur={add}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              add();
            }
            if (event.key === "Backspace" && !text && values.length) onChange(values.slice(0, -1));
          }}
          className="min-h-9 w-36 rounded-full border border-dashed border-black/30 bg-transparent px-3.5 text-base transition-colors outline-none! placeholder:text-slate hover:border-black/60 focus:border-solid focus:border-azure focus:ring-3 focus:ring-azure/20 md:text-sm"
        />
      )}
    </div>
  );
}
