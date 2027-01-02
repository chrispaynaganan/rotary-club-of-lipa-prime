"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { asLink, type PageLink } from "@/content/links";
import { Icon, PhotoBox } from "../editor/kit";
import { buttonClass } from "../ui";
import { Floating, Pick, type Option } from "./pick";

export type Values = Record<string, unknown>;
type Photo = { src: string; alt: string; focus: number };

export type FormField = {
  key: string;
  label: string;
  hint?: string;
  kind?: "text" | "lines" | "email" | "pick" | "link" | "photo";
  placeholder?: string;
  required?: boolean;
  /** For "pick": the list, and whether something else may be typed. */
  options?: Option[];
  free?: boolean;
  /** For "link": the site's own pages. */
  links?: PageLink[];
  /** Other fields that follow from this choice. */
  also?: (value: string) => Values;
  /** Corrects what was typed. An empty answer means it can't be used, and `wrong` says why. */
  fix?: (text: string) => string;
  wrong?: string;
};

const box =
  "squircle block min-h-11 w-full rounded-xl border border-black/30 bg-white px-3.5 py-2.5 text-base transition-colors outline-none! placeholder:text-slate hover:border-black/60 focus:border-azure focus:ring-3 focus:ring-azure/20 aria-invalid:border-red-700 aria-invalid:ring-red-700/15";

function problem(field: FormField, value: unknown) {
  if (field.kind === "photo") return "";
  const text = String(value ?? "").trim();
  if (!text) return field.required ? (field.kind === "link" ? "Choose the page it opens." : field.kind === "pick" ? "Choose one from the list." : "This can’t be empty.") : "";
  if (field.kind === "email" && !/^\S+@\S+\.\S+$/.test(text)) return "This doesn’t look like an email address. It needs an @ and a dot, like name@example.com.";
  if (field.fix && !field.fix(text)) return field.wrong ?? "This can’t be used.";
  return "";
}

type FormProps = {
  fields: FormField[];
  value: Values;
  onSave: (value: Values) => void;
  onClose: () => void;
  save?: string;
  onRemove?: () => void;
  remove?: string;
  /** Keeps the buttons in view at the bottom of a side panel. */
  tall?: boolean;
};

/** A small form with one Save button. Mistakes are explained beside the field once you leave it, and clear as you fix them. */
export function EditForm({ fields, value: first, onSave, onClose, save = "Save", onRemove, remove = "Remove", tall }: FormProps) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [value, setValue] = useState(first);
  const [left, setLeft] = useState<string[]>([]);
  const set = (part: Values) => setValue((old) => ({ ...old, ...part }));

  useEffect(() => {
    // Waits for the panel or card around it to open.
    const timer = setTimeout(() => form.current?.querySelector<HTMLElement>("input:not([hidden]), textarea, [role=combobox]")?.focus({ preventScroll: true }), tall ? 340 : 20);
    return () => clearTimeout(timer);
  }, [tall]);

  const row = (field: FormField) => {
    const now = value[field.key];
    const error = left.includes(field.key) ? problem(field, now) : "";
    const about = error || field.hint ? `${id}-${field.key}-about` : undefined;
    const change = (text: string) => set({ [field.key]: text, ...field.also?.(text) });
    const shared = {
      id: `${id}-${field.key}`,
      value: String(now ?? ""),
      placeholder: field.placeholder,
      "aria-describedby": about,
      "aria-invalid": error ? true : undefined,
      onBlur: () => setLeft((old) => [...old, field.key]),
      className: box,
    };
    return (
      <div key={field.key} className="min-w-0">
        {field.kind === "pick" || field.kind === "link" || field.kind === "photo" ? (
          <p className="mb-1.5 text-sm font-medium">{field.label}</p>
        ) : (
          <label htmlFor={shared.id} className="mb-1.5 block text-sm font-medium">
            {field.label}
          </label>
        )}
        {field.kind === "photo" ? (
          <div className="text-sm">
            <PhotoBox value={now as Photo} onChange={({ src, alt, focus }) => set({ [field.key]: { src, alt, focus } })} />
          </div>
        ) : field.kind === "pick" ? (
          <Pick
            label={field.label}
            value={shared.value}
            options={field.options ?? []}
            search={(field.options?.length ?? 0) > 10 || field.free}
            make={field.free ? (text) => text : undefined}
            placeholder={field.placeholder}
            onChange={change}
          />
        ) : field.kind === "link" ? (
          <Pick
            label={field.label}
            value={shared.value}
            options={(field.links ?? []).map((link) => ({ value: link.href, label: link.name }))}
            search
            make={asLink}
            makeLabel={(link) => `Open ${link.replace(/^https?:\/\//, "")}`}
            placeholder="Choose a page"
            help="Choose a page, or paste a full link such as facebook.com/yourclub."
            show={(link) => link.replace(/^https?:\/\//, "")}
            onChange={change}
          />
        ) : field.kind === "lines" ? (
          <textarea {...shared} rows={2} onChange={(event) => change(event.target.value)} className={`${box} field-sizing-content max-h-60 resize-none`} />
        ) : (
          <input {...shared} type={field.kind === "email" ? "email" : "text"} autoComplete="off" onChange={(event) => change(event.target.value)} />
        )}
        {(error || field.hint) && (
          <p id={about} className={`mt-1.5 text-sm ${error ? "font-medium text-red-800" : "text-slate"}`}>
            {error || field.hint}
          </p>
        )}
      </div>
    );
  };

  return (
    <form
      ref={form}
      noValidate
      className={tall ? "flex min-h-0 flex-1 flex-col" : ""}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const pressed = (event.nativeEvent as SubmitEvent).submitter !== null;
        if (!pressed && JSON.stringify(value) === JSON.stringify(first)) return onClose();
        const wrong = fields.find((field) => problem(field, value[field.key]));
        if (wrong) {
          setLeft(fields.map((field) => field.key));
          return document.getElementById(`${id}-${wrong.key}`)?.focus();
        }
        onClose();
        const clean = Object.fromEntries(fields.filter((field) => field.fix && value[field.key]).map((field) => [field.key, field.fix!(String(value[field.key]))]));
        if (JSON.stringify(value) !== JSON.stringify(first)) onSave({ ...value, ...clean });
      }}
    >
      <div className={tall ? "grid min-h-0 flex-1 auto-rows-max grid-cols-1 gap-5 overflow-y-auto overscroll-contain px-6 pt-1 pb-8" : "grid gap-4 p-3.5"}>{fields.map(row)}</div>
      <div className={`flex items-center gap-2 ${tall ? "border-t border-hairline px-6 py-4" : "sticky -bottom-1.5 -mx-1.5 -mb-1.5 border-t border-hairline bg-white px-5 py-3"}`}>
        <button type="submit" className={buttonClass()}>
          {save}
        </button>
        <button type="button" onClick={onClose} className="squircle min-h-11 rounded-xl px-4 text-sm transition-colors hover:bg-black/5">
          Cancel
        </button>
        {onRemove && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onRemove();
            }}
            className="squircle ml-auto min-h-11 rounded-xl px-3 text-sm text-red-800 transition-colors hover:bg-red-50"
          >
            {remove}
          </button>
        )}
      </div>
    </form>
  );
}

type EditableProps = Omit<FormProps, "onClose" | "tall"> & { label: string; className: string; disabled?: boolean; children: ReactNode };

/** Something you click to change where it stands. Clicking away keeps what you typed; Escape and Cancel don't. */
export function Editable({ label, className, disabled, children, ...form }: EditableProps) {
  const button = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  function close() {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  }
  return (
    <>
      <button ref={button} type="button" disabled={disabled} aria-haspopup="dialog" aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)} className={className}>
        {children}
      </button>
      {open && (
        <Floating wide anchor={button} label={label} onClose={(escaped) => (escaped ? setOpen(false) : card.current?.querySelector("form")?.requestSubmit())}>
          <div ref={card}>
            <EditForm {...form} onClose={close} />
          </div>
        </Floating>
      )}
    </>
  );
}

/** One setting: its name, what it says now, and a pencil. An empty one says what to add. */
export function Row({ label, text, add, disabled, ...form }: Omit<EditableProps, "children" | "className"> & { text: string; add: string }) {
  return (
    <Editable
      {...form}
      label={text ? `${label}: ${text}. Change` : add}
      disabled={disabled}
      className="group flex min-h-13 w-full items-center gap-3 border-t border-hairline px-5 py-2 text-left md:gap-4 text-sm transition-colors first:border-t-0 enabled:hover:bg-black/3 aria-expanded:bg-azure/6"
    >
      <span className="w-20 shrink-0 text-slate md:w-26">{label}</span>
      {text ? <span className="line-clamp-2 min-w-0 flex-1 wrap-anywhere">{text}</span> : <span className={`flex-1 font-medium ${disabled ? "text-slate" : "text-azure"}`}>{disabled ? "Not set yet" : add}</span>}
      {!disabled && <Icon name={text ? "pencil" : "plus"} className={`size-4 transition-colors ${text ? "text-black/35 group-hover:text-black group-aria-expanded:text-azure" : "text-azure"}`} />}
    </Editable>
  );
}

const phone = "(width < 48rem)";

/** A titled group of settings. On a phone it folds to one line, so the whole screen can be read at a glance. */
export function Block({
  id,
  title,
  note,
  sum,
  start,
  children,
  className = "",
}: {
  id?: string;
  title: string;
  note?: ReactNode;
  /** Shown while it is folded. */ sum?: string;
  /** Open to begin with. */ start?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const body = useId();
  const box = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(Boolean(start));
  useEffect(() => {
    if (!id || location.hash !== `#${id}`) return;
    // A link that points here opens it.
    const frame = requestAnimationFrame(() => {
      setOpen(true);
      if (matchMedia(phone).matches) requestAnimationFrame(() => box.current?.scrollIntoView({ block: "start" }));
    });
    return () => cancelAnimationFrame(frame);
  }, [id]);
  return (
    <section ref={box} id={id} aria-label={title} className={`squircle min-w-0 scroll-mt-4 self-start overflow-clip rounded-2xl bg-white shadow-sm shadow-navy/5 target:ring-2 target:ring-azure ${className}`}>
      <h2 className="md:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={body}
          onClick={() => setOpen(!open)}
          className="flex min-h-15 w-full items-center justify-between gap-4 px-5 py-2.5 text-left transition-colors active:bg-black/4"
        >
          <span className="min-w-0">
            <span className="block font-semibold tracking-tight">{title}</span>
            {!open && sum && <span className="block truncate text-sm text-slate">{sum}</span>}
          </span>
          <Icon name="down" className={`size-4 text-slate transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
        </button>
      </h2>
      <div className="flex min-h-12 flex-wrap items-baseline justify-between gap-x-4 px-5 pt-4 pb-2 max-md:hidden">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        {note && <p className="text-sm text-slate">{note}</p>}
      </div>
      <div id={body} className={open ? "" : "max-md:hidden"}>
        {children}
      </div>
    </section>
  );
}
