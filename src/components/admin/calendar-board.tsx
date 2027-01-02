"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { addMonths, clock, fullDate, longDate, monthName, timeRange, weekdays } from "@/lib/dates";
import { isMeeting, kinds, missing, type ClubEvent } from "@/lib/events";
import { deleteEvent, saveEvent } from "@/server/actions";
import type { EventRow } from "@/server/events";
import { findEvents, type FoundEvent } from "@/server/find";
import { control, Labeled } from "../action-form";
import { Icon } from "../editor/kit";
import { buttonClass } from "../ui";
import { TimePick } from "./pick";
import { PageHead, Saving } from "./head";
import { Filter, Marked, NoMatch, useFind } from "./search";
import { useSearch } from "./search-area";
import { PanelBody, SidePanel } from "./side-panel";
import { useToast } from "./toast";

const looks: Record<string, { pill: string; dot: string; title: string }> = {
  "Regular meeting": { pill: "bg-amber-100 text-amber-950", dot: "bg-amber-500", title: "Regular club meeting" },
  "Board meeting": { pill: "bg-blue-100 text-blue-950", dot: "bg-blue-600", title: "Board meeting" },
  "Service project": { pill: "bg-green-100 text-green-950", dot: "bg-green-600", title: "" },
  Fellowship: { pill: "bg-pink-100 text-pink-950", dot: "bg-pink-600", title: "Club fellowship" },
  "District event": { pill: "bg-violet-100 text-violet-950", dot: "bg-violet-600", title: "" },
  Other: { pill: "bg-stone-200 text-stone-950", dot: "bg-stone-500", title: "" },
};
const look = (kind: string) => looks[kind] ?? looks.Other;

type Fields = Omit<EventRow, "id"> & { id: string };
type Focus = "title" | "topic" | "minutes";
type Pop = { what: "new"; date: string } | { what: "event"; id: string; date: string } | { what: "more"; date: string } | null;

type Props = {
  month: string;
  days: string[];
  events: ClubEvent[];
  rows: EventRow[];
  today: string;
  canEdit: boolean;
  meeting: { start: string; end: string; venue: string; isSet: boolean };
  /** Opens a new event on this day straight away. */
  start: string;
  /** Shows this event straight away, when a search result led here. */
  open: string;
};

const formOf = (fields: Fields) => {
  const form = new FormData();
  for (const [key, value] of Object.entries({ ...fields, start: fields.start_time, end: fields.end_time })) {
    if (typeof value !== "boolean") form.set(key, String(value));
    else if (value) form.set(key, "on");
  }
  return form;
};

/** A white card beside the day or event it belongs to, with a pointer. It keeps itself inside the calendar. */
function Card({ anchor, fallback, label, children }: { anchor: string; /** Used when an event is folded behind “View more”. */ fallback: string; label: string; children: ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const element = card.current!;
    const root = element.parentElement!;
    function place() {
      const target = root.querySelector<HTMLElement>(anchor) ?? root.querySelector<HTMLElement>(fallback);
      if (!target) return;
      const box = root.getBoundingClientRect();
      const at = target.getBoundingClientRect();
      const right = at.right + 14 + element.offsetWidth < Math.min(box.right + 24, innerWidth);
      const middle = at.top - box.top + Math.min(at.height, 60) / 2;
      const lowest = Math.max(box.height, innerHeight - box.top - 16) - element.offsetHeight;
      const top = Math.max(-40, Math.min(middle - 72, lowest));
      element.style.left = `${right ? at.right - box.left + 14 : at.left - box.left - element.offsetWidth - 14}px`;
      element.style.top = `${top}px`;
      element.style.transformOrigin = `${right ? "0%" : "100%"} ${middle - top}px`;
      tip.current!.style.top = `${Math.max(20, Math.min(middle - top, element.offsetHeight - 24))}px`;
      tip.current!.dataset.side = right ? "left" : "right";
    }
    place();
    const watch = new ResizeObserver(place);
    watch.observe(element);
    watch.observe(root);
    return () => watch.disconnect();
  }, [anchor, fallback]);

  useEffect(() => {
    const box = card.current!.getBoundingClientRect();
    if (box.bottom > innerHeight) scrollBy({ top: box.bottom - innerHeight + 24, behavior: "smooth" });
    card.current!.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={card} role="dialog" aria-label={label} data-card="" className="pill-in squircle absolute z-30 w-88 rounded-3xl bg-lift shadow-panel">
      <span ref={tip} aria-hidden className="absolute size-4 -translate-y-1/2 rotate-45 rounded-xs bg-lift data-[side=left]:-left-1.5 data-[side=right]:-right-1.5" />
      <div className="relative">{children}</div>
    </div>
  );
}

function CardHead({ title, onClose }: { title: ReactNode; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-hairline py-2 pr-2 pl-5">
      <h3 className="min-w-0 font-medium">{title}</h3>
      <button type="button" aria-label="Close" onClick={onClose} className="squircle grid size-10 shrink-0 place-items-center rounded-xl hover:bg-black/6">
        <Icon name="close" />
      </button>
    </div>
  );
}

function Kinds({ value, onChange }: { value: string; onChange: (kind: string) => void }) {
  return (
    <div role="group" aria-label="What is it?" className="flex flex-wrap gap-1.5">
      {kinds.map((kind) => (
        <button
          key={kind}
          type="button"
          aria-pressed={value === kind}
          onClick={() => onChange(kind)}
          className={`squircle flex min-h-9 items-center gap-2 rounded-xl border px-3 text-sm transition-colors ${value === kind ? `border-black/60 ${look(kind).pill}` : "border-hairline hover:border-black/40"}`}
        >
          <span aria-hidden className={`size-2 rounded-full ${look(kind).dot}`} />
          {kind}
        </button>
      ))}
    </div>
  );
}

export function CalendarBoard({ month, days, events, rows, today, canEdit, meeting, start, open }: Props) {
  const router = useRouter();
  const toast = useToast();
  const blank = (date: string, kind: string = kinds[0]): Fields => ({
    id: "",
    date,
    kind,
    title: look(kind).title,
    start_time: isMeeting(kind) ? meeting.start : "",
    end_time: isMeeting(kind) ? meeting.end : "",
    venue: isMeeting(kind) ? meeting.venue : "",
    topic: "",
    speaker: "",
    agenda: "",
    minutes: "",
    minutes_public: false,
    published: true,
  });
  const [pop, setPop] = useState<Pop>(() => {
    const event = events.find((item) => item.id === open);
    return event ? { what: "event", id: event.id, date: event.date } : start && canEdit ? { what: "new", date: start } : null;
  });
  const { text: search, setText: setSearch, onEnter } = useSearch();
  const [show, setShow] = useState("");
  const [time, setTime] = useState("next");
  const [all, setAll] = useState(false);
  const [draft, setDraft] = useState<Fields>(() => blank(start || today));
  const [hidden, setHidden] = useState<string[]>([]);
  const [picked, setPicked] = useState(events.find((item) => item.id === open)?.date ?? (today.startsWith(month) ? today : `${month}-01`));
  const [panel, setPanel] = useState<{ open: boolean; fields: Fields; focus: Focus; round: number }>(() => ({ open: false, fields: blank(today), focus: "title", round: 0 }));
  const [error, setError] = useState("");
  const [busy, run] = useTransition();
  const [small, setSmall] = useState(false);

  useEffect(() => {
    const media = matchMedia("(width < 48rem)");
    const read = () => setSmall(media.matches);
    read();
    media.addEventListener("change", read);
    return () => media.removeEventListener("change", read);
  }, []);

  // A click outside, or Escape, puts the card away.
  useEffect(() => {
    if (!pop) return;
    const key = (event: KeyboardEvent) => event.key === "Escape" && setPop(null);
    const down = (event: PointerEvent) => !(event.target as Element).closest("[data-card], [data-day], dialog") && setPop(null);
    addEventListener("keydown", key);
    addEventListener("pointerdown", down);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("pointerdown", down);
    };
  }, [pop]);

  const grid = useRef<HTMLDivElement>(null);
  /** How many events fit in a day before the rest fold behind "View more". */
  const [fit, setFit] = useState(3);
  useEffect(() => {
    const element = grid.current!;
    const size = new ResizeObserver(() => element.offsetHeight && setFit(Math.max(1, Math.floor((element.offsetHeight / (days.length / 7) - 37) / 24))));
    size.observe(element);
    return () => size.disconnect();
  }, [days.length]);

  const text = search.trim();
  const finding = Boolean(text || show);
  const { list: found, busy: looking, failed } = useFind(findEvents, [text, show], finding);

  const shown = events.filter((event) => !hidden.includes(event.kind));
  const on = (date: string) => shown.filter((event) => event.date === date);
  const inMonth = (kind: string) => events.filter((event) => event.kind === kind && event.date.startsWith(month)).length;
  const event = pop?.what === "event" ? events.find((item) => item.id === pop.id) : undefined;

  function create(date: string) {
    if (!canEdit) return;
    setError("");
    setDraft(blank(date));
    setPop({ what: "new", date });
  }
  const fieldsOf = (item: ClubEvent): Fields => rows.find((row) => row.id === item.id) ?? { ...blank(item.date, item.kind), title: item.title, venue: item.venue, start_time: item.start, end_time: item.end };
  function openPanel(fields: Fields, focus: Focus = "title") {
    setPop(null);
    setError("");
    setPanel((old) => ({ open: true, fields, focus, round: old.round + 1 }));
  }

  function save(fields: Fields, done: () => void) {
    setError("");
    run(async () => {
      const answer = await saveEvent({}, formOf(fields)).catch((): Awaited<ReturnType<typeof saveEvent>> => ({ error: "That couldn’t be saved. Check your connection and try again." }));
      if (answer.error) return setError(answer.error);
      done();
      router.refresh();
      const id = answer.id!;
      toast(fields.id ? `${fields.title} is saved.` : `${fields.title} is on the calendar for ${longDate(fields.date)}.`, fields.id ? {} : { undo: () => void deleteEvent(id).then(() => router.refresh()) });
      if (!fields.date.startsWith(month)) router.push(`/admin/calendar?month=${fields.date.slice(0, 7)}`);
    });
  }

  function remove(item: ClubEvent) {
    const fields = fieldsOf(item);
    setPop(null);
    setPanel((old) => ({ ...old, open: false }));
    run(async () => {
      const answer = await deleteEvent(item.id).catch(() => ({ error: "That couldn’t be deleted. Check your connection and try again." }));
      if ("error" in answer && answer.error) return toast(answer.error, { bad: true });
      router.refresh();
      toast(`${fields.title} is deleted.`, { undo: () => void saveEvent({}, formOf({ ...fields, id: "" })).then(() => router.refresh()) });
    });
  }

  const quickForm = (
    <form
      onSubmit={(submit) => {
        submit.preventDefault();
        save(draft, () => setPop(null));
      }}
      className="grid gap-4 p-5"
    >
      <Kinds
        value={draft.kind}
        onChange={(kind) => {
          const next = blank(draft.date, kind);
          const own = draft.title && draft.title !== look(draft.kind).title;
          setDraft({ ...next, title: own ? draft.title : next.title });
        }}
      />
      <Labeled label="Name">
        <input
          data-first
          required
          value={draft.title}
          placeholder={draft.kind === "Service project" ? "For example, Tree planting" : "What is it called?"}
          onChange={(input) => setDraft({ ...draft, title: input.target.value })}
          className={control}
        />
      </Labeled>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="mb-1.5 font-sans text-sm font-medium">Starts</p>
          <TimePick optional label="Starts" value={draft.start_time} onChange={(start_time) => setDraft({ ...draft, start_time })} />
        </div>
        <div>
          <p className="mb-1.5 font-sans text-sm font-medium">Ends</p>
          <TimePick optional label="Ends" value={draft.end_time} after={draft.start_time} onChange={(end_time) => setDraft({ ...draft, end_time })} />
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${buttonClass()} w-full`}>
        {busy ? "Adding" : "Add to the calendar"}
      </button>
      <button type="button" onClick={() => openPanel(draft)} className="min-h-9 text-sm underline decoration-black/35 underline-offset-4 hover:decoration-black">
        Add the topic, venue and agenda too
      </button>
    </form>
  );

  function details(item: ClubEvent) {
    const needs = missing(item, today);
    const isProject = item.id.startsWith("project-");
    const isRegular = item.id.startsWith("regular-");
    const fields = fieldsOf(item);
    return (
      <div className="grid gap-4 p-5">
        <div>
          <p className={`inline-flex min-h-7 items-center rounded-full px-3 text-xs font-medium ${look(item.kind).pill}`}>{item.kind}</p>
          <p className="mt-2.5 text-lg leading-snug font-semibold tracking-tight">{item.title}</p>
          <p className="mt-1 text-sm leading-normal text-slate">{[fullDate(item.date), timeRange(item.start, item.end)].filter(Boolean).join(", ")}</p>
          {item.venue && <p className="text-sm leading-normal text-slate">{item.venue}</p>}
        </div>
        {(item.topic || isMeeting(item.kind)) && (
          <dl className="squircle grid gap-2.5 rounded-2xl bg-field px-4 py-3 text-sm">
            <div>
              <dt className="text-slate">{isProject ? "About" : "Topic"}</dt>
              <dd className="line-clamp-3">{item.topic || "Not added yet"}</dd>
            </div>
            {isMeeting(item.kind) && item.date <= today && (
              <div>
                <dt className="text-slate">Minutes</dt>
                <dd>{item.minutes ? (fields.minutes_public ? "Posted for everyone" : "Posted for members") : "Not written yet"}</dd>
              </div>
            )}
          </dl>
        )}
        {isProject ? (
          <Link href={`/admin/editor?page=${encodeURIComponent(item.href)}`} className={buttonClass()}>
            Open this project
          </Link>
        ) : (
          canEdit && (
            <div className="grid gap-2">
              <button type="button" data-first onClick={() => openPanel(fields, needs === "minutes" ? "minutes" : needs === "topic" ? "topic" : "title")} className={`${buttonClass()} w-full`}>
                {needs === "minutes" ? "Write the minutes" : needs === "topic" ? "Add the topic" : "Edit"}
              </button>
              {(needs || !isRegular) && (
                <div className="flex justify-between">
                  {needs ? (
                    <button type="button" onClick={() => openPanel(fields)} className="squircle min-h-10 rounded-xl px-3 text-sm hover:bg-black/5">
                      Change the details
                    </button>
                  ) : (
                    <span />
                  )}
                  {!isRegular && (
                    <button type="button" disabled={busy} onClick={() => remove(item)} className="squircle min-h-10 rounded-xl px-3 text-sm text-red-800 hover:bg-red-50">
                      Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        )}
      </div>
    );
  }

  const pill = (item: ClubEvent, inList = false) => {
    const needs = missing(item, today);
    const active = pop?.what === "event" && pop.id === item.id;
    return (
      <button
        key={item.id}
        type="button"
        data-event={item.id}
        aria-label={`${item.title}, ${item.kind}, ${[fullDate(item.date), timeRange(item.start, item.end)].filter(Boolean).join(", ")}${needs ? `. Needs ${needs === "minutes" ? "minutes" : "a topic"}` : ""}`}
        onClick={(click) => {
          click.stopPropagation();
          setPop({ what: "event", id: item.id, date: item.date });
        }}
        className={`pill-in relative flex w-full shrink-0 items-center justify-between gap-2 rounded-full px-3 whitespace-nowrap transition-shadow hover:shadow-md ${inList ? "min-h-11 text-sm" : "min-h-5.5 text-xs"} ${look(item.kind).pill} ${active ? "ring-2 ring-black/50" : ""}`}
      >
        {needs && <span aria-hidden title={needs === "minutes" ? "Needs minutes" : "Needs a topic"} className="size-2 shrink-0 rounded-full bg-red-600 ring-2 ring-white/70" />}
        {/* The time steps aside when the name needs the room: it wraps to a second line, which isn't shown. */}
        <span className={`flex min-w-0 flex-1 flex-wrap justify-between gap-x-2 overflow-hidden ${inList ? "h-5" : "h-4"}`}>
          <span className="max-w-full truncate">{item.title}</span>
          {item.start && <span className="opacity-75">{clock(item.start).replace(":00", "")}</span>}
        </span>
      </button>
    );
  };

  const closePop = () => setPop(null);
  const heading = pop?.what === "new" ? longDate(pop.date) : pop?.what === "more" ? longDate(pop.date) : "";
  const body = pop?.what === "new" ? quickForm : event ? details(event) : pop?.what === "more" ? <div className="grid gap-2 p-5">{on(pop.date).map((item) => pill(item, true))}</div> : null;
  const needy = events.filter((item) => item.date.startsWith(month) && missing(item, today)).length;
  const step = "squircle grid size-10 place-items-center rounded-xl hover:bg-black/6";
  const agenda = on(picked);

  const inTime = (item: FoundEvent, which = time) => !which || (which === "next" ? item.date >= today : item.date < today);
  const allowed = (found ?? []).filter((item) => !hidden.includes(item.kind));
  const results = allowed.filter((item) => inTime(item));
  // The past reads best from the latest back.
  if (time === "past") results.reverse();
  const listed = all ? results : results.slice(0, 20);
  function goTo(item: FoundEvent) {
    setSearch("");
    setShow("");
    if (item.date.startsWith(month) && events.some((entry) => entry.id === item.id)) {
      setPicked(item.date);
      setPop({ what: "event", id: item.id, date: item.date });
    } else router.push(`/admin/calendar?month=${item.date.slice(0, 7)}&open=${encodeURIComponent(item.id)}`, { scroll: false });
  }
  const clear = () => {
    setSearch("");
    setShow("");
    setHidden([]);
  };
  // Opening the first result with Enter always uses what is on the screen now.
  const firstRef = useRef<() => void>(() => {});
  useEffect(() => {
    firstRef.current = () => results[0] && goTo(results[0]);
  });
  useEffect(() => {
    onEnter(() => firstRef.current());
    return () => onEnter(null);
  }, [onEnter]);

  const count = (kind: string) => (finding ? (found ?? []).filter((item) => item.kind === kind && inTime(item)).length : inMonth(kind));

  const resultList = (
    <section aria-label="Found events" aria-busy={looking} className={`squircle rounded-2xl bg-white p-4 shadow-sm shadow-navy/5 transition-opacity ${looking && found ? "opacity-60" : ""}`}>
      <div role="group" aria-label="When" className="squircle inline-flex gap-0.5 rounded-xl bg-black/6 p-1">
        {[
          { key: "next", name: "Coming up" },
          { key: "past", name: "Past" },
          { key: "", name: "Any time" },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={time === item.key}
            onClick={() => {
              setTime(item.key);
              setAll(false);
            }}
            className="squircle min-h-9 rounded-lg px-3 text-sm text-black/70 transition-colors hover:text-black aria-pressed:bg-lift aria-pressed:font-medium aria-pressed:text-black aria-pressed:shadow-sm"
          >
            {item.name} <span className="font-normal text-slate tabular-nums">{allowed.filter((entry) => inTime(entry, item.key)).length}</span>
          </button>
        ))}
      </div>
      <div className="mt-4">
        {failed && !looking ? (
          <p role="alert" className="text-sm text-red-800">
            The search didn’t answer. Check your connection, then type again.
          </p>
        ) : !found ? (
          <p className="text-sm text-slate">Searching</p>
        ) : results.length === 0 ? (
          !looking && (
            <NoMatch
              text={
                allowed.length
                  ? `Nothing ${time === "next" ? "coming up" : "in the past"} matches. Look under “Any time”.`
                  : text
                    ? `No events match “${text}”.`
                    : show === "needs"
                      ? "Every meeting has its topic and minutes."
                      : "Everything is published."
              }
              onClear={clear}
            />
          )
        ) : (
          <ul>
            {listed.map((item, i) => (
              <li key={item.id}>
                {item.date.slice(0, 7) !== listed[i - 1]?.date.slice(0, 7) && <h3 className={`px-3 pb-1 text-sm font-semibold ${i ? "mt-4" : ""}`}>{monthName(item.date)}</h3>}
                <button type="button" onClick={() => goTo(item)} className="squircle flex min-h-14 w-full items-center gap-4 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-black/4">
                  <span className="w-10 shrink-0 text-center">
                    <span className="block text-xs text-slate">{fullDate(item.date).slice(0, 3)}</span>
                    <span className="block text-lg leading-tight font-semibold tabular-nums">{Number(item.date.slice(8))}</span>
                  </span>
                  <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${look(item.kind).dot}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">
                      <Marked text={item.title} search={text} />
                    </span>
                    <span className="line-clamp-1 text-slate">
                      {[timeRange(item.start, item.end), item.about ? "" : item.kind].filter(Boolean).join(", ")}
                      {item.about && (
                        <>
                          {item.start && ", "}
                          <Marked text={item.about} search={text} />
                        </>
                      )}
                    </span>
                    {item.needs && <span className="block text-red-800 sm:hidden">{item.needs === "minutes" ? "Needs minutes" : "Needs a topic"}</span>}
                  </span>
                  {item.needs && <span className="shrink-0 text-red-800 max-sm:hidden">{item.needs === "minutes" ? "Needs minutes" : "Needs a topic"}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
        {results.length > listed.length && (
          <button type="button" onClick={() => setAll(true)} className="squircle mt-2 min-h-10 rounded-xl px-3 text-sm font-medium text-azure transition-colors hover:bg-azure/8">
            Show {results.length - listed.length} more
          </button>
        )}
      </div>
    </section>
  );

  return (
    <>
      <PageHead
        title={
          <span className="flex items-center gap-1">
            <span aria-live="polite" className="mr-2">
              {finding ? "Calendar" : monthName(month)}
            </span>
            {!finding && (
              <>
                <Link href={`/admin/calendar?month=${addMonths(month, -1)}`} scroll={false} aria-label="Previous month" className={step}>
                  <Icon name="right" className="size-5 rotate-180" />
                </Link>
                <Link href={`/admin/calendar?month=${addMonths(month, 1)}`} scroll={false} aria-label="Next month" className={step}>
                  <Icon name="right" className="size-5" />
                </Link>
                {!today.startsWith(month) && (
                  <Link href="/admin/calendar" scroll={false} className="squircle grid min-h-10 place-items-center rounded-xl px-3 text-sm font-normal tracking-normal hover:bg-black/6">
                    Today
                  </Link>
                )}
                {!meeting.isSet && canEdit && (
                  <Link
                    href="/admin/content/settings#meeting"
                    className="squircle grid min-h-10 place-items-center rounded-xl px-3 text-sm font-medium tracking-normal text-azure transition-colors hover:bg-azure/8 max-lg:hidden"
                  >
                    Set the day the club meets
                  </Link>
                )}
              </>
            )}
          </span>
        }
        action={
          <>
            <Filter
              label="Show"
              value={show}
              options={[
                { value: "", label: "All events" },
                { value: "needs", label: "Needs a topic or minutes", count: needy },
                { value: "drafts", label: "Kept as a draft" },
              ]}
              onChange={(next) => {
                setShow(next);
                setAll(false);
                setTime(next === "needs" ? "" : "next");
                setPop(null);
              }}
            />
            {canEdit && (
              <button type="button" data-day="" onClick={() => create(small ? picked : today.startsWith(month) ? today : `${month}-01`)} className={buttonClass()}>
                Add<span className="max-md:sr-only">&nbsp;an event</span>
              </button>
            )}
          </>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          {canEdit ? <Saving kind="live" /> : <p className="text-sm text-slate">You can look at everything here, but not change it.</p>}
          <div className="flex min-w-0 items-center gap-2 max-xl:w-full">
            <div aria-label="Show or hide kinds of events" role="group" className="-ml-4 flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-1 pl-4 md:ml-0 md:flex-wrap md:pl-0">
              {kinds.map((kind) => {
                const off = hidden.includes(kind);
                return (
                  <button
                    key={kind}
                    type="button"
                    aria-pressed={!off}
                    onClick={() => setHidden(off ? hidden.filter((item) => item !== kind) : [...hidden, kind])}
                    className={`flex min-h-9 shrink-0 items-center gap-2 rounded-full bg-white px-3 text-sm shadow-sm shadow-navy/5 transition-shadow hover:shadow-md ${off ? "text-slate line-through" : ""}`}
                  >
                    <span aria-hidden className={`size-2.5 rounded-full ${off ? "bg-black/20" : look(kind).dot}`} />
                    {kind}
                    {count(kind) > 0 && <span className="text-slate tabular-nums">{count(kind)}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </PageHead>

      {finding && resultList}

      <div className={finding ? "hidden" : "squircle relative rounded-2xl bg-white p-2 shadow-sm shadow-navy/5 md:p-3"}>
        <div aria-hidden className="grid grid-cols-7 text-center text-xs font-medium text-slate md:text-sm">
          {weekdays.map((name) => (
            <span key={name} className="py-2">
              <span className="md:hidden">{name[0]}</span>
              <span className="max-md:hidden">{name}</span>
            </span>
          ))}
        </div>
        <div ref={grid} style={{ "--weeks": days.length / 7 } as CSSProperties} className="month-grid squircle grid auto-rows-[minmax(0,1fr)] grid-cols-7 overflow-hidden rounded-xl border border-hairline">
          {days.map((day, i) => {
            const list = on(day);
            const isNew = pop?.what === "new" && pop.date === day;
            const space = isNew ? Math.max(0, fit - 1) : fit;
            // The line that says how many more there are needs a place too.
            const room = list.length > space ? Math.max(0, space - 1) : space;
            const more = list.length - room;
            const visible = more > 0 ? list.slice(0, room) : list;
            const other = !day.startsWith(month);
            return (
              <div
                key={day}
                data-day={day}
                onClick={() => (small ? setPicked(day) : create(day))}
                className={`group relative flex min-h-13 flex-col items-center gap-1 border-hairline p-1 transition-colors md:items-stretch md:gap-0.5 md:p-1.5 ${i % 7 ? "border-l" : ""} ${i > 6 ? "border-t" : ""} ${canEdit ? "cursor-pointer hover:bg-black/3" : ""} ${other ? "bg-black/2" : ""} ${isNew ? "bg-azure/6" : ""} ${small && picked === day ? "bg-azure/10" : ""}`}
              >
                <button
                  type="button"
                  aria-label={`${fullDate(day)}, ${list.length} ${list.length === 1 ? "event" : "events"}. ${small ? "Show this day" : canEdit ? "Add an event" : ""}`}
                  className={`flex items-center justify-between rounded-lg text-sm ${canEdit ? "" : "pointer-events-none"}`}
                >
                  <span className="pl-1 text-xs text-slate opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 max-md:hidden">{canEdit ? "Add an event" : ""}</span>
                  <span className={`grid size-7 place-items-center rounded-full md:size-6 ${day === today ? "bg-azure font-medium text-white" : other ? "text-slate" : ""}`}>{Number(day.slice(8))}</span>
                </button>
                <span aria-hidden className="flex gap-0.5 md:hidden">
                  {list.slice(0, 3).map((item) => (
                    <span key={item.id} className={`size-1.5 rounded-full ${look(item.kind).dot}`} />
                  ))}
                </span>
                <div className="flex flex-col gap-0.5 max-md:hidden">
                  {visible.map((item) => pill(item))}
                  {isNew && (
                    <span data-draft="" className={`pill-in block truncate rounded-full border border-dashed border-black/40 bg-white px-3 text-xs leading-5 ${draft.title ? "" : "text-slate"}`}>
                      {draft.title || "New event"}
                    </span>
                  )}
                  {more > 0 && (
                    <button
                      type="button"
                      data-more={day}
                      onClick={(click) => {
                        click.stopPropagation();
                        setPop({ what: "more", date: day });
                      }}
                      className="min-h-5.5 rounded-full text-xs font-medium hover:underline"
                    >
                      {list.length === more ? `${more} ${more === 1 ? "event" : "events"}` : `${more} more`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {pop && !finding && body && !small && (
          <Card
            key={`${pop.what}${pop.what === "event" ? pop.id : pop.date}`}
            label={heading || event?.title || "Event"}
            anchor={pop.what === "new" ? `[data-day="${pop.date}"]` : pop.what === "more" ? `[data-more="${pop.date}"]` : `[data-event="${pop.id}"]`}
            fallback={`[data-day="${pop.date}"]`}
          >
            <CardHead title={heading || "Event"} onClose={closePop} />
            {body}
          </Card>
        )}
      </div>

      {/* Phones: the day you tap is listed below the month, and cards come up from the bottom. */}
      <section aria-label={fullDate(picked)} className={finding ? "hidden" : "mt-6 md:hidden"}>
        <h3 className="font-semibold">{fullDate(picked)}</h3>
        <div className="mt-3 grid gap-2">
          {agenda.length ? agenda.map((item) => pill(item, true)) : <p className="text-sm text-slate">Nothing on this day.</p>}
          {canEdit && (
            <button type="button" data-day="" onClick={() => create(picked)} className={`${buttonClass("line")} mt-1 w-full`}>
              Add an event on {longDate(picked).split(",")[0]}
            </button>
          )}
        </div>
      </section>
      <SidePanel open={small && Boolean(body)} onClose={closePop} title={heading || "Event"}>
        <div className="-mt-3 overflow-y-auto">{small && body}</div>
      </SidePanel>

      <SidePanel
        guard
        open={panel.open}
        onClose={() => setPanel((old) => ({ ...old, open: false }))}
        title={panel.focus === "minutes" ? "Write the minutes" : panel.fields.id ? "Edit this event" : "Add an event"}
        text={panel.focus === "title" ? undefined : `${panel.fields.title}, ${longDate(panel.fields.date)}`}
      >
        <FullForm key={panel.round} fields={panel.fields} focus={panel.focus} busy={busy} error={error} onSave={(fields) => save(fields, () => setPanel((old) => ({ ...old, open: false })))} />
      </SidePanel>
    </>
  );
}

/** Everything about one event, in parts. The part you came for is open; the rest stays folded. */
function FullForm({ fields: first, focus, busy, error, onSave }: { fields: Fields; focus: Focus; busy: boolean; error: string; onSave: (fields: Fields) => void }) {
  const [fields, setFields] = useState(first);
  const set = (part: Partial<Fields>) => setFields((old) => ({ ...old, ...part }));
  const body = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      const target = body.current?.querySelector<HTMLElement>(`[name="${focus}"]`);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "center" });
    }, 360);
    return () => clearTimeout(timer);
  }, [focus]);

  return (
    <form
      ref={body}
      onSubmit={(event) => {
        event.preventDefault();
        onSave(fields);
      }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <PanelBody
        footer={
          <>
            {error && (
              <p role="alert" className="w-full text-sm text-red-800">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy} className={`${buttonClass()} w-full`}>
              {busy ? "Saving" : fields.id ? "Save" : "Add to the calendar"}
            </button>
          </>
        }
      >
        <Part title="When and where" note={[longDate(fields.date), timeRange(fields.start_time, fields.end_time)].filter(Boolean).join(", ")} open={focus === "title"}>
          <Kinds value={fields.kind} onChange={(kind) => set({ kind })} />
          <Labeled label="Name">
            <input name="title" required value={fields.title} onChange={(event) => set({ title: event.target.value })} className={control} />
          </Labeled>
          <Labeled label="Date">
            <input type="date" required value={fields.date} onChange={(event) => set({ date: event.target.value })} className={control} />
          </Labeled>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1.5 font-sans text-sm font-medium">Starts</p>
              <TimePick optional label="Starts" value={fields.start_time} onChange={(start_time) => set({ start_time })} />
            </div>
            <div>
              <p className="mb-1.5 font-sans text-sm font-medium">Ends</p>
              <TimePick optional label="Ends" value={fields.end_time} after={fields.start_time} onChange={(end_time) => set({ end_time })} />
            </div>
          </div>
          <Labeled label="Venue">
            <input value={fields.venue} onChange={(event) => set({ venue: event.target.value })} className={control} />
          </Labeled>
        </Part>
        <Part title="Topic and agenda" note={fields.topic ? "Added" : "Not added yet"} open={focus !== "minutes"}>
          <Labeled label="Topic" hint="One or two sentences. Everyone can read it.">
            <textarea name="topic" rows={3} value={fields.topic} onChange={(event) => set({ topic: event.target.value })} className={control} />
          </Labeled>
          <Labeled label="Speaker, if there is one">
            <input value={fields.speaker} onChange={(event) => set({ speaker: event.target.value })} className={control} />
          </Labeled>
          <Labeled label="Agenda" hint="Put each item on its own line. Everyone can read it.">
            <textarea rows={5} value={fields.agenda} onChange={(event) => set({ agenda: event.target.value })} className={control} />
          </Labeled>
        </Part>
        <Part title="Minutes" note={fields.minutes ? "Written" : "For after the meeting"} open={focus === "minutes" || fields.minutes !== ""}>
          <Labeled label="What was discussed and decided">
            <textarea name="minutes" rows={12} value={fields.minutes} onChange={(event) => set({ minutes: event.target.value })} className={control} />
          </Labeled>
          <div>
            <p className="mb-2 text-sm font-medium">Who can read them?</p>
            <div className="squircle flex rounded-xl bg-field p-1">
              {[false, true].map((value) => (
                <button
                  key={String(value)}
                  type="button"
                  aria-pressed={fields.minutes_public === value}
                  onClick={() => set({ minutes_public: value })}
                  className="squircle min-h-10 flex-1 rounded-lg text-sm text-slate aria-pressed:bg-lift aria-pressed:font-medium aria-pressed:text-black aria-pressed:shadow-sm"
                >
                  {value ? "Everyone" : "Members only"}
                </button>
              ))}
            </div>
          </div>
        </Part>
        <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" checked={!fields.published} onChange={(event) => set({ published: !event.target.checked })} className="mt-0.5 size-5 accent-azure" />
          <span>
            Keep this as a draft
            <span className="block text-slate">Only people who manage the calendar will see it.</span>
          </span>
        </label>
      </PanelBody>
    </form>
  );
}

function Part({ title, note, open: start, children }: { title: string; note: string; open: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(start);
  return (
    <section className="squircle rounded-2xl border border-hairline">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-2 text-left">
        <span>
          <span className="block text-sm font-semibold">{title}</span>
          {!open && <span className="block text-sm text-slate">{note}</span>}
        </span>
        <Icon name="down" className={`size-4 transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="grid gap-4 px-4 pt-1 pb-5">{children}</div>}
    </section>
  );
}
