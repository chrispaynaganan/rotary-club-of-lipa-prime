"use client";

import Image from "next/image";
import { useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { builtInPhotos } from "@/content/defaults";
import type { Picture } from "@/content/sections";

const paths = {
  back: "M10 3 5 8l5 5",
  down: "m4 6 4 4 4-4",
  right: "m6 4 4 4-4 4",
  up: "M8 13V3M4 7l4-4 4 4",
  downArrow: "M8 3v10M4 9l4 4 4-4",
  plus: "M8 3v10M3 8h10",
  minus: "M3 8h10",
  close: "m4 4 8 8m0-8-8 8",
  search: "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm3.3-1.2L13.5 13.5",
  undo: "M3 6.5h6.5a3.5 3.5 0 0 1 0 7H7M6 3.5l-3 3 3 3",
  redo: "M13 6.5H6.5a3.5 3.5 0 0 0 0 7H9M10 3.5l3 3-3 3",
  eye: "M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8ZM8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  eyeOff: "M6.2 3.8A6 6 0 0 1 8 3.5C12 3.5 14.5 8 14.5 8a12 12 0 0 1-2 2.5M4 5C2.4 6.2 1.5 8 1.5 8S4 12.5 8 12.5c1 0 1.9-.3 2.7-.7M2.5 2.5l11 11",
  copy: "M6 6h7.5v7.5H6zM10 6V2.5H2.5V10H6",
  trash: "M3 4.5h10M6.5 4.5v-2h3v2M4.5 4.5l.5 9h6l.5-9M6.8 7v4M9.2 7v4",
  grip: "M6 4h.01M10 4h.01M6 8h.01M10 8h.01M6 12h.01M10 12h.01",
  cursor: "m3.5 2.5 9 4-3.8 1.4L7.3 12z",
  hand: "M5 8V4.2a1 1 0 0 1 2 0V7m0-.5V3a1 1 0 0 1 2 0v3.5M9 7V4a1 1 0 0 1 2 0v3.5m0-.5v-1a1 1 0 0 1 2 0v3.5a4 4 0 0 1-4 4H8c-1.5 0-2.3-.5-3.2-1.8L3 9.2a1 1 0 0 1 1.6-1.1L5 8.6",
  desktop: "M2 3h12v7.5H2zM6 13.5h4M8 10.5v3",
  tablet: "M3.5 2h9v12h-9zM7.5 12h1",
  phone: "M5 1.5h6v13H5zM7.5 12.5h1",
  all: "M1.5 3.5h7v6h-7zM10 5.5h2.5v6H10zM3.5 12h3",
  sections: "M2.5 2.5h11v3.5h-11zM2.5 8h11v5.5h-11z",
  pages: "M4 1.5h5l3.5 3.5v9.5H4zM9 1.5V5h3.5",
  text: "M3 4V2.5h10V4M8 2.5v11M6 13.5h4",
  photo: "M2 3h12v10H2zM2 11l3.5-3.5L9 11l2-2 3 3M10.5 6.5h.01",
  list: "M2.5 4h11M2.5 8h11M2.5 12h11",
  club: "M8 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM3 13.5c.5-2.5 2.5-4 5-4s4.5 1.5 5 4",
  play: "M8 14.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM6.8 5.7 10.5 8l-3.7 2.3z",
  history: "M2.5 8A5.5 5.5 0 1 0 4.5 3.8M2.5 2.5v3h3M8 5v3l2 1.5",
  link: "M6.5 9.5a2.5 2.5 0 0 0 3.6 0l2.3-2.3a2.5 2.5 0 0 0-3.6-3.6l-.8.8M9.5 6.5a2.5 2.5 0 0 0-3.6 0L3.6 8.8a2.5 2.5 0 0 0 3.6 3.6l.8-.8",
  help: "M6 6a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2M8 11.5h.01M8 14.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z",
  left: "M2.5 4h11M2.5 8h7M2.5 12h9",
  center: "M2.5 4h11M4.5 8h7M3.5 12h9",
  calendar: "M2.5 3.5h11v10h-11zM2.5 6.5h11M5.5 2v3M10.5 2v3",
  settings: "M2.5 4.5h6M11.5 4.5h2M2.5 11.5h2M7.5 11.5h6M10 6.3a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6ZM6 13.3a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z",
  mail: "M2 3.5h12v9H2zM2.5 4 8 8.5 13.5 4",
  chart: "M2.5 13.5h11M4 11V8M8 11V3.5M12 11V6",
  people: "M6 7.5a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6ZM1.5 13c.4-2.3 2.2-3.6 4.5-3.6s4.1 1.3 4.5 3.6M10.5 3a2.3 2.3 0 0 1 0 4.4M12 9.7c1.3.5 2.2 1.6 2.5 3.3",
  pencil: "m3 13 .6-2.7L11 2.9l2.1 2.1-7.4 7.4zM9.5 4.4l2.1 2.1",
  check: "m3.5 8.5 3 3 6-7",
  swap: "M3 5.5h9M9.5 3 12 5.5 9.5 8M13 10.5H4M6.5 8 4 10.5 6.5 13",
};
export type IconName = keyof typeof paths;

export const Icon = ({ name, className = "size-4" }: { name: IconName; className?: string }) => (
  <svg aria-hidden viewBox="0 0 16 16" fill="none" className={`shrink-0 ${className}`}>
    <path d={paths[name]} stroke="currentColor" strokeWidth={name === "grip" ? 1.8 : 1.3} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const panel = "panel editor-ui squircle rounded-2xl bg-white/92 font-sans text-ui text-black shadow-panel backdrop-blur-xl";
export const field =
  "squircle block min-h-8 w-full rounded-lg border border-transparent bg-field px-2.5 py-1.5 font-sans text-ui text-black transition-colors placeholder:text-slate hover:border-black/15 focus:border-azure focus:bg-white focus:outline-none disabled:opacity-60";

export function IconButton({ icon, label, active, className = "", ...props }: { icon: IconName; label: string; active?: boolean } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`squircle grid size-8 shrink-0 place-items-center rounded-lg transition duration-150 ease-out-strong active:scale-95 disabled:pointer-events-none disabled:opacity-35 ${active ? "bg-azure text-white" : "hover:bg-black/7"} ${className}`}
      {...props}
    >
      <Icon name={icon} />
    </button>
  );
}

const looks = { main: "bg-gold text-coal hover:bg-gold-deep", plain: "bg-field hover:bg-black/10", quiet: "hover:bg-black/7" };
export const uiButton = (look: keyof typeof looks = "plain") =>
  `squircle inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg px-3 font-sans text-ui font-medium whitespace-nowrap transition duration-150 ease-out-strong active:scale-97 disabled:pointer-events-none disabled:opacity-45 ${looks[look]}`;

export function Group({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-3 border-t border-black/8 px-4 py-4 first:border-t-0">
      <div className="flex min-h-5 items-center justify-between">
        <h3 className="font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Named({ label, children, row }: { label: string; children: ReactNode; row?: boolean }) {
  return (
    <label className={row ? "grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-2" : "grid gap-1"}>
      <span className="text-slate">{label}</span>
      {children}
    </label>
  );
}

export function TextBox({ label, value, onChange, lines, placeholder }: { label: string; value: string; onChange: (value: string) => void; lines?: boolean; placeholder?: string }) {
  return (
    <Named label={label}>
      {lines ? (
        <textarea value={value} placeholder={placeholder} rows={2} onChange={(event) => onChange(event.target.value)} className={`${field} field-sizing-content max-h-72 resize-none`} />
      ) : (
        <input value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className={field} />
      )}
    </Named>
  );
}

/** A few choices side by side. */
export function Choices({ label, value, options, onChange }: { label: string; value: string | number; options: { value: string | number; name: string; icon?: IconName }[]; onChange: (value: string | number) => void }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-2">
      <span className="text-slate">{label}</span>
      <div className="squircle flex rounded-lg bg-field p-0.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            title={option.name}
            aria-label={option.name}
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className="squircle grid min-h-7 min-w-0 flex-1 place-items-center rounded-md px-1 text-slate transition-colors hover:text-black aria-pressed:bg-lift aria-pressed:font-medium aria-pressed:text-black aria-pressed:shadow-sm"
          >
            {option.icon ? <Icon name={option.icon} /> : option.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={value} onClick={() => onChange(!value)} className="group flex min-h-8 items-center justify-between gap-3 text-left">
      <span className="text-slate">{label}</span>
      <span className="h-4.5 w-7.5 shrink-0 rounded-full bg-black/25 p-0.5 transition-colors group-aria-checked:bg-azure">
        <span className="block size-3.5 rounded-full bg-snow shadow-sm transition-transform duration-150 ease-out-strong group-aria-checked:translate-x-3" />
      </span>
    </button>
  );
}

/** A number with a slider. Drag, type, or use the arrow keys. */
export function Amount({ label, value, range: [min, max], step = 1, unit = "", onChange }: { label: string; value: number; range: [number, number]; step?: number; unit?: string; onChange: (value: number) => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  const keep = (text: string) => {
    const number = Math.round(Number(text));
    if (text.trim() !== "" && Number.isFinite(number)) onChange(Math.min(max, Math.max(min, number)));
    setTyped(null);
  };
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)_3.5rem] items-center gap-2">
      <span aria-hidden className="text-slate">
        {label}
      </span>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} className="h-8 w-full min-w-0" />
      <input
        aria-label={`${label}${unit && `, ${unit}`}`}
        inputMode="numeric"
        value={typed ?? value}
        onChange={(event) => setTyped(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={(event) => typed !== null && keep(event.target.value)}
        onKeyDown={(event) => event.key === "Enter" && keep(event.currentTarget.value)}
        className={`${field} px-1 text-center tabular-nums`}
      />
    </div>
  );
}

/** Suggests the site's own pages and accepts any full address. */
export function LinkBox({ value, links, onChange }: { value: string; links: { href: string; name: string }[]; onChange: (value: string) => void }) {
  const id = useId();
  const known = links.find((link) => link.href === value);
  const [typed, setTyped] = useState<string | null>(null);
  const bad = value !== "" && !/^(\/(?!\/)|#|https?:\/\/|mailto:|tel:|calendar:$)/.test(value);
  function pick(text: string) {
    setTyped(text);
    onChange(links.find((link) => link.name === text)?.href ?? text.trim());
  }
  return (
    <Named label="Opens">
      <input
        list={id}
        value={typed ?? known?.name ?? value}
        placeholder="Choose a page or paste a link"
        onFocus={(event) => event.target.select()}
        onChange={(event) => pick(event.target.value)}
        onBlur={() => setTyped(null)}
        className={field}
      />
      <datalist id={id}>
        {links.map((link) => (
          <option key={link.href} value={link.name} />
        ))}
      </datalist>
      {bad && <span className="text-red-800">Start with / for a page here, or https:// for another site.</span>}
    </Named>
  );
}

/** Shrinks a photo in the browser, which also removes its location data, then stores it. */
export async function uploadPhoto(file: File): Promise<string> {
  const picture = await createImageBitmap(file).catch(() => {
    throw new Error("That file couldn’t be read. Try a JPEG or PNG photo.");
  });
  const scale = Math.min(1, 2200 / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  const body = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.84));
  const response = await fetch("/api/media", { method: "POST", body, headers: { "x-file-name": encodeURIComponent(file.name.slice(0, 100)) } }).catch(() => null);
  const answer = await response?.json().catch(() => null);
  if (!response?.ok) throw new Error(answer?.error ?? "The photo couldn’t be uploaded. Check your connection.");
  return answer.src;
}

/** A photo whose important part can be dragged into place. */
export function PhotoBox({ value, onChange, describe = true }: { value: Picture; onChange: (value: Picture) => void; describe?: boolean }) {
  const file = useRef<HTMLInputElement>(null);
  const [library, setLibrary] = useState<{ src: string; name: string }[] | null>(null);
  const [note, setNote] = useState("");

  async function upload(chosen?: File) {
    if (!chosen) return;
    setNote("Uploading");
    try {
      onChange({ src: await uploadPhoto(chosen), alt: "", focus: 50, x: 50 });
      setNote("");
    } catch (error) {
      setNote((error as Error).message);
    }
  }
  async function browse() {
    if (library) return setLibrary(null);
    const response = await fetch("/api/media").catch(() => null);
    setLibrary([...(response?.ok ? (await response.json()).photos : []), ...builtInPhotos.map((photo) => ({ src: photo.src, name: photo.alt }))]);
  }
  function aim(event: React.PointerEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const at = (position: number, size: number) => Math.round(Math.min(100, Math.max(0, (position / size) * 100)));
    onChange({ ...value, x: at(event.clientX - box.left, box.width), focus: at(event.clientY - box.top, box.height) });
  }

  return (
    <div
      className="grid gap-2"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        upload(event.dataTransfer.files[0]);
      }}
    >
      {value.src ? (
        <button
          type="button"
          aria-label={`Part to keep in view: ${value.x ?? 50}% across, ${value.focus}% down. Use the arrow keys to move it.`}
          className="squircle relative aspect-4/3 touch-none cursor-crosshair overflow-hidden rounded-lg bg-stage"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            aim(event);
          }}
          onPointerMove={(event) => event.buttons && aim(event)}
          onKeyDown={(event) => {
            const step = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[event.key];
            if (!step) return;
            event.preventDefault();
            event.stopPropagation();
            const at = (number: number) => Math.min(100, Math.max(0, number));
            onChange({ ...value, x: at((value.x ?? 50) + step[0]), focus: at(value.focus + step[1]) });
          }}
        >
          <Image src={value.src} alt="" fill sizes="280px" className="object-cover" draggable={false} />
          <span aria-hidden className="absolute size-6 -translate-1/2 rounded-full border-2 border-white shadow-md ring-1 ring-black/40" style={{ left: `${value.x ?? 50}%`, top: `${value.focus}%` }} />
        </button>
      ) : (
        <button type="button" onClick={() => file.current?.click()} className="squircle grid aspect-5/2 place-items-center rounded-lg border border-dashed border-black/25 text-slate hover:border-azure hover:text-azure">
          Drop a photo here, or browse
        </button>
      )}
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={uiButton()} onClick={() => file.current?.click()}>
          {value.src ? "Replace" : "Upload"}
        </button>
        <button type="button" className={uiButton()} aria-expanded={library !== null} onClick={browse}>
          Your photos
        </button>
        {value.src && (
          <button type="button" className={uiButton("quiet")} onClick={() => onChange({ src: "", alt: "", focus: 50, x: 50 })}>
            Remove
          </button>
        )}
        <input ref={file} type="file" accept="image/*" hidden aria-label="Photo file" onChange={(event) => upload(event.target.files?.[0]).finally(() => file.current && (file.current.value = ""))} />
      </div>
      <p role="status" className="text-slate empty:hidden">
        {note}
      </p>
      {library && (
        <ul className="grid max-h-56 grid-cols-3 gap-1.5 overflow-y-auto">
          {library.map((photo) => (
            <li key={photo.src}>
              <button
                type="button"
                aria-label={`Use ${photo.name || "this photo"}`}
                onClick={() => {
                  onChange({ src: photo.src, alt: builtInPhotos.find((item) => item.src === photo.src)?.alt ?? "", focus: 50, x: 50 });
                  setLibrary(null);
                }}
                className="squircle relative block aspect-square w-full overflow-hidden rounded-md hover:opacity-85"
              >
                <Image src={photo.src} alt="" fill sizes="100px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {value.src && describe && <TextBox lines label="Describe it for people who can’t see it" value={value.alt} onChange={(alt) => onChange({ ...value, alt })} />}
    </div>
  );
}

/** A list whose entries can be dragged by their grip, or moved with the arrow keys while the grip is focused. `flow` is for entries that sit side by side and wrap. */
export function Sortable<T>({
  items,
  keyOf,
  onMove,
  children,
  fixed = 0,
  disabled,
  flow,
  className,
}: {
  items: T[];
  keyOf: (item: T, i: number) => string;
  onMove: (from: number, to: number) => void;
  children: (item: T, i: number, grip: ReactNode) => ReactNode;
  /** Entries at the start that stay where they are. */
  fixed?: number;
  disabled?: boolean;
  flow?: boolean;
  className?: string;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const spot = (x: number, y: number) => {
    const rows = [...list.current!.children];
    const i = rows.findIndex((row) => {
      const box = row.getBoundingClientRect();
      return flow ? y < box.top || (y < box.bottom && x < box.left + box.width / 2) : y < box.top + box.height / 2;
    });
    return Math.max(fixed, i === -1 ? rows.length : i);
  };
  const edge = (before: boolean) => (flow ? `inset-y-0 w-0.5 ${before ? "-left-1" : "-right-1"}` : `inset-x-0 h-0.5 ${before ? "-top-px" : "-bottom-px"}`);
  return (
    <ul ref={list} className={className}>
      {items.map((item, i) => (
        <li key={keyOf(item, i)} className={`relative min-w-0 ${drag?.from === i ? "opacity-40" : ""}`}>
          {drag && drag.to !== drag.from && drag.to !== drag.from + 1 && (drag.to === i || (drag.to === items.length && i === items.length - 1)) && (
            <span aria-hidden className={`pointer-events-none absolute z-10 rounded-full bg-azure ${edge(drag.to === i)}`} />
          )}
          {children(
            item,
            i,
            i < fixed || disabled ? null : (
              <button
                type="button"
                title="Drag to move"
                aria-label={`Move item ${i + 1} of ${items.length}. Use the arrow keys.`}
                className="grid h-8 w-7 shrink-0 cursor-grab touch-none place-items-center rounded-sm text-slate/60 transition-colors hover:text-black active:cursor-grabbing"
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  setDrag({ from: i, to: i });
                }}
                onPointerMove={(event) => drag && setDrag({ ...drag, to: spot(event.clientX, event.clientY) })}
                onPointerUp={() => {
                  if (drag && drag.to !== drag.from && drag.to !== drag.from + 1) onMove(drag.from, drag.to);
                  setDrag(null);
                }}
                onPointerCancel={() => setDrag(null)}
                onKeyDown={(event) => {
                  const to = ["ArrowUp", "ArrowLeft"].includes(event.key) ? i - 1 : ["ArrowDown", "ArrowRight"].includes(event.key) ? i + 2 : -1;
                  if (to < fixed || to > items.length) return;
                  event.preventDefault();
                  event.stopPropagation();
                  onMove(i, to);
                }}
              >
                <Icon name="grip" />
              </button>
            ),
          )}
        </li>
      ))}
    </ul>
  );
}
