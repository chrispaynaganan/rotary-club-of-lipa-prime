"use client";

import Image from "next/image";
import { createContext, useContext, useEffect, useRef, useState, useTransition } from "react";
import { builtInPhotos, type DocKey } from "@/content/defaults";
import { emptyOf, shapes, type Json } from "@/content/fit";
import { months, weekdays } from "@/lib/dates";
import { saveDoc, type Result } from "@/server/actions";
import { control, Labeled } from "../action-form";
import { Icon, Sortable, uploadPhoto } from "../editor/kit";
import { moved } from "../editor/state";
import { buttonClass } from "../ui";
import { SidePanel } from "./side-panel";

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
  weekday: "Which day does the club meet?",
  weeks: "Which weeks of the month?",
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
  list: "Drag to change the order",
};

const hints: Record<string, string> = {
  href: "A page on this site, such as /contact, or a full address starting with https://",
  alt: "Describe the photo for people who can’t see it.",
  slug: "Leave empty to make it from the title. Changing it breaks links people already shared.",
  weekday: "Regular meetings then appear on the calendar by themselves.",
  body: "Leave a blank line between paragraphs.",
  message: "Leave a blank line between paragraphs.",
  headline: "Each line shows on its own line.",
};

const long = ["text", "intro", "body", "message", "description", "summary", "headline", "guests", "highlightsNote", "footerText", "stripText", "subscribeText", "joinText", "helps"];
const nameOf = (key: string) => names[key] ?? key.replace(/([a-z])([A-Z])/g, (_, end, start) => `${end} ${start.toLowerCase()}`).replace(/^./, (letter) => letter.toUpperCase());

export const Locked = createContext(false);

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
      onChange({ src: await uploadPhoto(chosen), alt: "", focus: 50 });
      setNote("Photo added. Describe it below, then save.");
    } catch (error) {
      setNote((error as Error).message);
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
        {value.src ? (
          <Image src={value.src} alt="" fill sizes="224px" style={{ objectPosition: `50% ${value.focus}%` }} className="object-cover" />
        ) : (
          <span className="grid h-full place-items-center text-sm text-slate">No photo</span>
        )}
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

const adds: Record<string, string> = { "Main menu": "Add a menu link", "Footer menu": "Add a footer column", Links: "Add a link", Topics: "Add a topic" };

const isPhoto = (value: Json): value is PhotoValue => typeof value === "object" && !Array.isArray(value) && "src" in value && "focus" in value;

const titleOf = (item: Json, i: number) => {
  const fields = item as Record<string, Json>;
  return String(fields.title || fields.name || fields.role || fields.label || fields.month || `Item ${i + 1}`);
};

/** A list to drag into order. One row is open at a time, and removing a row can be undone. */
function ListField({ label, shape, value, onChange }: { label: string; shape: Json; value: Json[]; onChange: (value: Json[]) => void }) {
  const locked = useContext(Locked);
  const [open, setOpen] = useState<number | null>(null);
  const [removed, setRemoved] = useState<{ item: Json; at: number } | null>(null);

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-base font-semibold tracking-tight">{label}</legend>
      {value.length === 0 && <p className="squircle rounded-2xl border border-dashed border-black/25 px-4 py-5 text-center text-sm text-slate">Nothing here yet.</p>}
      <div className={`squircle overflow-hidden rounded-2xl ${value.length ? "border border-hairline" : ""}`}>
        <Sortable
          items={value}
          keyOf={(_, i) => String(i)}
          disabled={locked || value.length < 2}
          onMove={(from, to) => {
            setOpen(null);
            setRemoved(null);
            onChange(moved(value, from, to));
          }}
        >
          {(item, i, grip) => {
            const fields = item as Record<string, Json>;
            const title = titleOf(item, i);
            const extra = fields.role && fields.name ? String(fields.role) : "";
            return (
              <div className={`group/item ${i ? "border-t border-hairline" : ""} ${open === i ? "bg-azure/4" : "hover:bg-black/3"}`}>
                <div className="flex min-h-13 items-center gap-1 pr-2 pl-2">
                  {grip ?? <span className="w-2" />}
                  <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex min-h-13 min-w-0 flex-1 items-center gap-2 pl-1 text-left">
                    <span className="min-w-0 flex-1 truncate">
                      {title}
                      {extra && <span className="text-slate">, {extra}</span>}
                    </span>
                    <Icon name="down" className={`size-4 text-slate transition-transform duration-150 ${open === i ? "rotate-180" : ""}`} />
                  </button>
                </div>
                {open === i && (
                  <div className="grid grid-cols-1 gap-5 px-4 pt-1 pb-5">
                    <Fields shape={shape} value={item} onChange={(next) => onChange(value.map((old, n) => (n === i ? next : old)))} />
                    {!locked && (
                      <button
                        type="button"
                        className="squircle -ml-3 min-h-10 justify-self-start rounded-xl px-3 text-sm text-red-800 hover:bg-red-50"
                        onClick={() => {
                          setOpen(null);
                          setRemoved({ item, at: i });
                          onChange(value.filter((_, n) => n !== i));
                        }}
                      >
                        Remove {title}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          }}
        </Sortable>
      </div>
      {removed && (
        <p role="status" className="squircle mt-2 flex items-center justify-between gap-4 rounded-xl bg-field py-1 pr-1 pl-4 text-sm">
          <span className="truncate">{titleOf(removed.item, removed.at)} is removed.</span>
          <button
            type="button"
            className="squircle min-h-9 rounded-lg px-3 font-medium text-azure hover:bg-black/5"
            onClick={() => {
              onChange(value.toSpliced(removed.at, 0, removed.item));
              setRemoved(null);
            }}
          >
            Undo
          </button>
        </p>
      )}
      {!locked && (
        <button
          type="button"
          className="squircle mt-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium text-azure hover:bg-azure/8"
          onClick={() => {
            setRemoved(null);
            setOpen(value.length);
            onChange([...value, emptyOf(shape)]);
          }}
        >
          <Icon name="plus" /> {adds[label] ?? "Add another"}
        </button>
      )}
    </fieldset>
  );
}

/** Ticks for "the 1st and 3rd week", kept as text such as "1, 3". */
function WeeksField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const locked = useContext(Locked);
  const chosen: string[] = value.match(/[1-5]/g) ?? [];
  return (
    <div role="group" aria-label={label}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <div className="flex flex-wrap gap-2">
        {["1st", "2nd", "3rd", "4th", "5th"].map((name, i) => {
          const week = String(i + 1);
          const on = chosen.includes(week);
          return (
            <button
              key={name}
              type="button"
              disabled={locked}
              aria-pressed={on}
              onClick={() => onChange((on ? chosen.filter((item) => item !== week) : [...chosen, week]).sort().join(", "))}
              className="squircle min-h-11 min-w-14 rounded-xl border border-black/35 px-3 text-sm aria-pressed:border-azure aria-pressed:bg-azure aria-pressed:text-white"
            >
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Fields({ shape, value, onChange }: { shape: Json; value: Json; onChange: (value: Json) => void }) {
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
        <fieldset key={key} id={key} className="scroll-mt-4 border-t border-hairline pt-5">
          <legend className="float-left mb-4 w-full text-base font-semibold tracking-tight">{label}</legend>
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
    if (key === "weeks") return <WeeksField key={key} label={label} value={text} onChange={set} />;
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

/** The part of a list or setting that is edited as a form. */
export const shapeFor = (doc: DocKey, only?: string[]): Json => (only ? Object.fromEntries(Object.entries(shapes[doc] as Record<string, Json>).filter(([key]) => only.includes(key))) : shapes[doc]);

type Props = { doc: DocKey; only?: string[]; value: Json; version: number; canEdit: boolean; history: { id: string; label: string; value: Json }[] };

export function DocEditor({ doc, only, value: saved, version, canEdit, history }: Props) {
  const [value, setValue] = useState(saved);
  const [currentVersion, setCurrentVersion] = useState(version);
  const [changed, setChanged] = useState(false);
  const [result, setResult] = useState<Result>({});
  const [busy, start] = useTransition();
  const [past, setPast] = useState(false);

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
      <div className="grid max-w-170 grid-cols-1 gap-7">
        <Fields shape={shapeFor(doc, only)} value={value} onChange={edit} />
      </div>
      {canEdit && (
        <div className="sticky bottom-0 z-20 -mx-5 mt-8 -mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-b-2xl border-t border-hairline bg-white px-5 py-4 md:-mx-6 md:-mb-6 md:px-6">
          <button type="button" onClick={save} disabled={busy || !changed} className={`${buttonClass()} disabled:opacity-50`}>
            {busy ? "Saving" : "Save and publish"}
          </button>
          <p role="status" className={`text-sm ${result.error ? "text-red-800" : "text-slate"}`}>
            {result.error ?? (changed ? "Visitors will see your changes after you save." : (result.done ?? "Nothing to save yet."))}
          </p>
          <button type="button" onClick={() => setPast(true)} className="squircle ml-auto min-h-10 rounded-xl px-3 text-sm hover:bg-black/5">
            Earlier versions
          </button>
        </div>
      )}
      <SidePanel open={past} onClose={() => setPast(false)} title="Earlier versions" text="Choosing one fills the form. Nothing changes on the website until you save.">
        <ul className="overflow-y-auto px-3 pb-6">
          {history.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  edit(item.value);
                  setPast(false);
                }}
                className="squircle min-h-12 w-full rounded-xl px-3 text-left text-sm hover:bg-black/4"
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </SidePanel>
    </Locked.Provider>
  );
}
