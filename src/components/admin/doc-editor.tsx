"use client";

import Image from "next/image";
import { createContext, useContext, useEffect, useRef, useState, useTransition } from "react";
import { builtInPhotos, type DocKey } from "@/content/defaults";
import { emptyOf, shapes, type Json } from "@/content/fit";
import { months, weekdays } from "@/lib/dates";
import { saveDoc, type Result } from "@/server/actions";
import { control, Labeled, Message } from "../action-form";
import { buttonClass } from "../ui";

/** Names shown in the editor. Anything missing is written from its key, so "moreTitle" becomes "More title". */
const names: Record<string, string> = {
  href: "Link address",
  LinkedIn: "LinkedIn",
  YouTube: "YouTube",
  src: "Photo",
  alt: "Photo description",
  slug: "Page address",
  helps: "What they help with",
  intro: "Introduction",
  weekday: "Meeting day",
  weeks: "Weeks of the month",
  start: "Start time",
  end: "End time",
  showPreviewNote: "Show the preview note in the footer",
  allowSearchEngines: "Let Google and other search engines list the site",
  showMembershipCard: "Show the membership card picture",
  socials: "Social media",
  ask: "What to include",
  askTitle: "What to include: title",
  ways: "Focus areas and ways to help",
  body: "Full text",
  name: "Name",
  area: "Area of focus",
  highlightsNote: "Small note under the highlights",
  stripTitle: "Section above the footer: title",
  stripText: "Section above the footer: text",
  stripLinks: "Section above the footer: links",
  main: "Main menu",
  footer: "Footer menu",
  items: "List",
  list: "List",
};

const hints: Record<string, string> = {
  href: "A page on this site, such as /contact, or a full address starting with https://",
  alt: "Describe the photo for people who can’t see it.",
  slug: "Leave empty to make it from the title. Changing it breaks links people already shared.",
  weeks: "For example: 1, 3",
  weekday: "Once set, regular meetings appear on the calendar.",
  body: "Leave a blank line between paragraphs.",
  message: "Leave a blank line between paragraphs.",
  headline: "Each line shows on its own line.",
};

const long = ["text", "intro", "body", "message", "description", "summary", "headline", "guests", "highlightsNote", "footerText", "stripText", "subscribeText", "joinText", "helps"];
const nameOf = (key: string) => names[key] ?? key.replace(/([a-z])([A-Z])/g, (_, end, start) => `${end} ${start.toLowerCase()}`).replace(/^./, (letter) => letter.toUpperCase());

const Locked = createContext(false);

/** Shrinks a photo in the browser, which also removes its location data. */
async function shrink(file: File) {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, 2200 / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("empty"))), "image/jpeg", 0.84));
}

type PhotoValue = { src: string; alt: string; focus: number };

function PhotoField({ label, value, onChange }: { label: string; value: PhotoValue; onChange: (value: PhotoValue) => void }) {
  const locked = useContext(Locked);
  const file = useRef<HTMLInputElement>(null);
  const [library, setLibrary] = useState<{ src: string; name: string }[] | null>(null);
  const [note, setNote] = useState("");

  async function upload(chosen?: File) {
    if (!chosen) return;
    setNote("Uploading the photo");
    try {
      const response = await fetch("/api/media", { method: "POST", body: await shrink(chosen), headers: { "x-file-name": encodeURIComponent(chosen.name.slice(0, 100)) } });
      const answer = await response.json();
      if (!response.ok) return setNote(answer.error);
      onChange({ src: answer.src, alt: "", focus: 50 });
      setNote("Photo added. Describe it below, then save.");
    } catch {
      setNote("That file couldn’t be read. Try a JPEG or PNG photo.");
    }
  }

  async function browse() {
    if (library) return setLibrary(null);
    const own = builtInPhotos.map((photo) => ({ src: photo.src, name: photo.alt }));
    const response = await fetch("/api/media").catch(() => null);
    setLibrary([...(response?.ok ? (await response.json()).photos : []), ...own]);
  }

  return (
    <fieldset className="grid gap-4 sm:grid-cols-[14rem_1fr]">
      <legend className="mb-1.5 font-sans text-sm font-medium">{label}</legend>
      <div className="relative aspect-4/3 overflow-hidden border border-hairline bg-stage">
        {value.src ? <Image src={value.src} alt="" fill sizes="224px" style={{ objectPosition: `50% ${value.focus}%` }} className="object-cover" /> : <span className="grid h-full place-items-center text-sm text-slate">No photo</span>}
      </div>
      <div className="grid content-start gap-4">
        {!locked && (
          <div className="flex flex-wrap gap-2.5">
            <button type="button" className={buttonClass("line")} onClick={() => file.current?.click()}>
              Upload a photo
            </button>
            <button type="button" className={buttonClass("line")} aria-expanded={library !== null} onClick={browse}>
              Choose an existing one
            </button>
            {value.src && (
              <button type="button" className={buttonClass("line")} onClick={() => onChange({ src: "", alt: "", focus: 50 })}>
                Remove
              </button>
            )}
            <input ref={file} type="file" accept="image/*" hidden aria-label="Photo file" onChange={(event) => upload(event.target.files?.[0]).finally(() => file.current && (file.current.value = ""))} />
          </div>
        )}
        <p role="status" className="text-sm text-slate empty:hidden">
          {note}
        </p>
        {library && (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {library.map((photo) => (
              <li key={photo.src}>
                <button
                  type="button"
                  aria-label={`Use ${photo.name || "this photo"}`}
                  onClick={() => {
                    onChange({ src: photo.src, alt: builtInPhotos.find((item) => item.src === photo.src)?.alt ?? "", focus: 50 });
                    setLibrary(null);
                  }}
                  className="relative block aspect-square w-full"
                >
                  <Image src={photo.src} alt="" fill sizes="120px" className="object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {value.src && (
          <>
            <Labeled label="Photo description" hint={hints.alt}>
              <input value={value.alt} disabled={locked} onChange={(event) => onChange({ ...value, alt: event.target.value })} className={control} />
            </Labeled>
            <Labeled label="Which part to keep in view" hint="Left is the top of the photo, right is the bottom.">
              <input type="range" min={0} max={100} value={value.focus} disabled={locked} onChange={(event) => onChange({ ...value, focus: Number(event.target.value) })} className="h-11 w-full accent-black" />
            </Labeled>
          </>
        )}
      </div>
    </fieldset>
  );
}

const isPhoto = (value: Json): value is PhotoValue => typeof value === "object" && !Array.isArray(value) && "src" in value && "focus" in value;

function ListField({ label, shape, value, onChange }: { label: string; shape: Json; value: Json[]; onChange: (value: Json[]) => void }) {
  const locked = useContext(Locked);
  const [open, setOpen] = useState<number | null>(null);
  const small = "min-h-9 px-1 font-sans text-sm underline decoration-black/35 underline-offset-4 disabled:opacity-35";

  function move(from: number, to: number) {
    const next = [...value];
    next.splice(to, 0, ...next.splice(from, 1));
    setOpen(open === from ? to : open);
    onChange(next);
  }

  return (
    <fieldset>
      <legend className="mb-3 font-sans text-lg font-medium tracking-tight">{label}</legend>
      <ul className="border-b border-hairline">
        {value.length === 0 && <li className="border-t border-hairline py-4 text-slate">Nothing here yet.</li>}
        {value.map((item, i) => {
          const fields = item as Record<string, Json>;
          const title = String(fields.title || fields.name || fields.role || fields.label || fields.month || `Item ${i + 1}`);
          const extra = fields.role && fields.name ? String(fields.role) : "";
          return (
            <li key={i} className="border-t border-hairline">
              <div className="flex flex-wrap items-center gap-x-4 py-2">
                <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left">
                  <svg aria-hidden viewBox="0 0 16 16" fill="none" className={`size-3.5 shrink-0 transition-transform ${open === i ? "rotate-90" : ""}`}>
                    <path d="m6 3 5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="truncate">
                    {title}
                    {extra && <span className="text-slate">, {extra}</span>}
                  </span>
                </button>
                {!locked && (
                  <span className="flex gap-3">
                    <button type="button" className={small} disabled={i === 0} aria-label={`Move ${title} up`} onClick={() => move(i, i - 1)}>
                      Up
                    </button>
                    <button type="button" className={small} disabled={i === value.length - 1} aria-label={`Move ${title} down`} onClick={() => move(i, i + 1)}>
                      Down
                    </button>
                    <button
                      type="button"
                      className={small}
                      aria-label={`Remove ${title}`}
                      onClick={() => {
                        setOpen(null);
                        onChange(value.filter((_, n) => n !== i));
                      }}
                    >
                      Remove
                    </button>
                  </span>
                )}
              </div>
              {open === i && (
                <div className="grid gap-5 pt-2 pb-7 sm:pl-6.5">
                  <Fields shape={shape} value={item} onChange={(next) => onChange(value.map((old, n) => (n === i ? next : old)))} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!locked && (
        <button
          type="button"
          className={`${buttonClass("line")} mt-4`}
          onClick={() => {
            setOpen(value.length);
            onChange([...value, emptyOf(shape)]);
          }}
        >
          Add to {label.toLowerCase()}
        </button>
      )}
    </fieldset>
  );
}

function Fields({ shape, value, onChange }: { shape: Json; value: Json; onChange: (value: Json) => void }) {
  const locked = useContext(Locked);
  const fields = value as Record<string, Json>;
  return Object.entries(shape as Record<string, Json>).map(([key, kind]) => {
    const label = nameOf(key);
    const current = fields[key];
    const set = (next: Json) => onChange({ ...fields, [key]: next });

    if (Array.isArray(kind)) return <ListField key={key} label={label} shape={kind[0]} value={current as Json[]} onChange={set} />;
    if (isPhoto(kind)) return <PhotoField key={key} label={label} value={current as PhotoValue} onChange={(photo) => set(photo)} />;
    if (typeof kind === "object") {
      return (
        <fieldset key={key} className="border-t border-hairline pt-5">
          <legend className="float-left mb-4 w-full font-sans text-lg font-medium tracking-tight">{label}</legend>
          <div className="clear-both grid gap-5">
            <Fields shape={kind} value={current} onChange={set} />
          </div>
        </fieldset>
      );
    }
    if (typeof kind === "boolean") {
      return (
        <label key={key} className="flex min-h-11 items-center gap-3">
          <input type="checkbox" checked={current as boolean} disabled={locked} onChange={(event) => set(event.target.checked)} className="size-5 accent-black" />
          {label}
        </label>
      );
    }
    const text = current as string;
    const input = { value: text, disabled: locked, className: control };
    return (
      <Labeled key={key} label={label} hint={hints[key]}>
        {key === "weekday" || key === "month" ? (
          <select {...input} onChange={(event) => set(event.target.value)}>
            <option value="">Not set yet</option>
            {(key === "weekday" ? weekdays : months).map((day) => (
              <option key={day}>{day}</option>
            ))}
          </select>
        ) : long.includes(key) ? (
          <textarea {...input} rows={key === "body" || key === "message" ? 12 : text.length > 160 ? 5 : 3} onChange={(event) => set(event.target.value)} />
        ) : (
          <input {...input} type={key === "date" ? "date" : key === "start" || key === "end" ? "time" : key === "email" ? "email" : "text"} onChange={(event) => set(event.target.value)} />
        )}
      </Labeled>
    );
  });
}

type Props = { doc: DocKey; value: Json; version: number; canEdit: boolean; history: { id: string; label: string; value: Json }[] };

export function DocEditor({ doc, value: saved, version, canEdit, history }: Props) {
  const [value, setValue] = useState(saved);
  const [currentVersion, setCurrentVersion] = useState(version);
  const [changed, setChanged] = useState(false);
  const [result, setResult] = useState<Result>({});
  const [busy, start] = useTransition();

  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [changed]);

  function edit(next: Json) {
    setValue(next);
    setChanged(true);
    setResult({});
  }

  function save() {
    start(async () => {
      const answer = await saveDoc(doc, value, currentVersion).catch((): Awaited<ReturnType<typeof saveDoc>> => ({ error: "The page couldn’t be saved. Check your connection and try again." }));
      setResult(answer);
      if (answer.version === undefined) return;
      setCurrentVersion(answer.version);
      setValue(answer.value as Json);
      setChanged(false);
    });
  }

  return (
    <Locked.Provider value={!canEdit}>
      <div className="grid gap-12 xl:grid-cols-[1fr_18rem]">
        <div>
          <div className="grid gap-7">
            <Fields shape={shapes[doc]} value={value} onChange={edit} />
          </div>
          {canEdit && (
            <div className="sticky bottom-0 z-20 mt-10 flex flex-wrap items-center gap-4 border-t border-black bg-page py-4">
              <button type="button" onClick={save} disabled={busy || !changed} className={`${buttonClass()} disabled:opacity-50`}>
                {busy ? "Saving" : "Save and publish"}
              </button>
              <p className="text-sm text-slate">{changed ? "You have changes that aren’t saved." : "No changes to save."}</p>
              <Message result={result} />
            </div>
          )}
        </div>
        <aside>
          <h2 className="font-sans text-lg font-medium tracking-tight">Earlier versions</h2>
          <ul className="mt-3 border-b border-hairline">
            {history.map((item) => (
              <li key={item.id} className="border-t border-hairline py-3 text-sm">
                {item.label}
                {canEdit && (
                  <button type="button" onClick={() => edit(item.value)} className="mt-1 block min-h-9 underline decoration-black/35 underline-offset-4">
                    Load this version
                  </button>
                )}
              </li>
            ))}
          </ul>
          {canEdit && <p className="mt-3 text-sm leading-normal text-slate">Loading a version fills the form. Nothing changes on the website until you save.</p>}
        </aside>
      </div>
    </Locked.Provider>
  );
}
