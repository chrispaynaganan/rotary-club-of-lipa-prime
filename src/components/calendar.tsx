"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { addDays, addMonths, fullDate, monthGrid, monthName, timeRange, today, weekdays } from "@/lib/dates";
import type { ClubEvent } from "@/lib/events";
import { buttonClass } from "./ui";

export type CalendarInfo = {
  /** Regular schedule in words, shown until the exact days are set. */
  schedule: string;
  exactDays: boolean;
  monthlyFocus: string[];
};

type Loaded = { month: string; events: ClubEvent[]; failed?: boolean };

function Arrow({ label, back, onClick }: { label: string; back?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="squircle grid size-11 place-items-center rounded-xl border border-black transition duration-150 ease-out-strong hover:bg-black/6 active:scale-95">
      <svg aria-hidden viewBox="0 0 16 16" fill="none" className={`size-4 ${back ? "rotate-180" : ""}`}>
        <path d="m6 3 5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

/** Service days get a square and everything else a dot, so color isn't the only difference. */
const Mark = ({ kind }: { kind: string }) => <span aria-hidden className={`size-2 shrink-0 ${kind === "Service project" ? "rounded-xs bg-navy" : "rounded-full bg-gold-deep"}`} />;

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-t border-hairline py-4">
      <h4 className="font-sans text-sm font-medium">{title}</h4>
      <div className="mt-1.5 text-sm leading-normal whitespace-pre-line text-slate">{children}</div>
    </div>
  );
}

function EventDetails({ event, isPast, path }: { event: ClubEvent; isPast: boolean; path: string }) {
  const meeting = /meeting/i.test(event.kind);
  return (
    <article className="not-first:mt-8">
      <p className="flex items-center gap-2 text-sm text-slate">
        <Mark kind={event.kind} />
        {event.kind}
      </p>
      <h3 className="mt-1.5 font-sans text-xl font-medium tracking-tight">{event.title}</h3>
      <p className="mt-1.5 mb-4 text-sm leading-normal">{[timeRange(event.start, event.end), event.venue].filter(Boolean).join(", ")}</p>
      {(event.topic || meeting) && <Part title={meeting ? "Topic" : "About"}>{event.topic || "The topic hasn’t been posted yet."}</Part>}
      {event.speaker && <Part title="Speaker">{event.speaker}</Part>}
      {event.agenda && <Part title="Agenda">{event.agenda}</Part>}
      {(event.minutes || event.locked || (meeting && isPast)) && (
        <Part title="Minutes">
          {event.locked ? (
            <>
              Members can{" "}
              <Link href={`/member-login?next=${encodeURIComponent(path)}`} className="text-black underline underline-offset-2">
                sign in
              </Link>{" "}
              to read the minutes.
            </>
          ) : (
            event.minutes || "The minutes haven’t been posted yet."
          )}
        </Part>
      )}
      <div className="flex flex-wrap gap-3 border-t border-hairline pt-5">
        {event.href && (
          <Link href={event.href} className={buttonClass("line")}>
            See the project
          </Link>
        )}
        {event.kind === "Regular meeting" && !isPast && (
          <Link href="/events#rsvp" className={buttonClass()}>
            Tell us you’re coming
          </Link>
        )}
      </div>
    </article>
  );
}

/** Month view. Choosing a day shows what happens on it, beside the grid or below it on a phone. */
export function ClubCalendar({ schedule, exactDays, monthlyFocus }: CalendarInfo) {
  const [now, setNow] = useState("");
  const [month, setMonth] = useState("");
  const [picked, setPicked] = useState("");
  const [loaded, setLoaded] = useState<Loaded>({ month: "", events: [] });
  const grid = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);

  // "Today" is only known in the browser, since the page itself is built ahead of time.
  useEffect(() => {
    const date = today();
    const frame = requestAnimationFrame(() => {
      setNow(date);
      setMonth(date.slice(0, 7));
      setPicked(date);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!month) return;
    const request = new AbortController();
    fetch(`/api/calendar?month=${month}`, { signal: request.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((data: { events: ClubEvent[] }) => setLoaded({ month, events: data.events }))
      .catch(() => !request.signal.aborted && setLoaded({ month, events: [], failed: true }));
    return () => request.abort();
  }, [month]);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${picked}"]`)?.focus();
  }, [picked, month]);

  function choose(day: string) {
    setPicked(day);
    setMonth(day.slice(0, 7));
  }

  function turn(count: number) {
    const next = addMonths(month, count);
    setMonth(next);
    setPicked(now.startsWith(next) ? now : `${next}-01`);
  }

  function keys(event: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!step) return;
    event.preventDefault();
    moveFocus.current = true;
    choose(addDays(picked, step));
  }

  if (!month) return <div className="min-h-150" />;

  const ready = loaded.month === month;
  const events = ready ? loaded.events : [];
  const chosen = events.filter((event) => event.date === picked);
  const inMonth = events.filter((event) => event.date.startsWith(month));

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
      <div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 aria-live="polite" className="font-sans text-2xl font-semibold tracking-tight">
              {monthName(month)}
            </h3>
            <p className="mt-1 text-sm text-slate">Rotary’s focus: {monthlyFocus[Number(month.slice(5)) - 1]}</p>
          </div>
          <div className="flex gap-2">
            {!now.startsWith(month) && (
              <button type="button" onClick={() => choose(now)} className={`${buttonClass("line")} max-sm:hidden`}>
                Today
              </button>
            )}
            <Arrow back label="Previous month" onClick={() => turn(-1)} />
            <Arrow label="Next month" onClick={() => turn(1)} />
          </div>
        </div>

        <div aria-hidden className="mt-6 grid grid-cols-7 font-sans text-xs text-slate">
          {weekdays.map((name) => (
            <span key={name} className="pb-2 pl-2">
              {name.slice(0, 3)}
            </span>
          ))}
        </div>
        <div
          ref={grid}
          role="group"
          aria-label={`Days in ${monthName(month)}`}
          onKeyDown={keys}
          className={`grid grid-cols-7 border-t border-l border-hairline transition-opacity duration-150 ${ready ? "" : "opacity-60"}`}
        >
          {monthGrid(month).map((day) => {
            const list = events.filter((event) => event.date === day);
            const isPicked = day === picked;
            return (
              <button
                key={day}
                type="button"
                data-day={day}
                tabIndex={isPicked ? 0 : -1}
                aria-pressed={isPicked}
                aria-current={day === now ? "date" : undefined}
                aria-label={`${fullDate(day)}. ${list.map((event) => event.title).join(", ") || "Nothing scheduled"}`}
                onClick={() => choose(day)}
                className={`relative flex min-h-13 min-w-0 flex-col gap-1.5 border-r border-b border-hairline p-1.5 text-left transition-colors focus-visible:z-10 sm:min-h-21 sm:p-2 ${isPicked ? "bg-white" : "hover:bg-white/60"} ${day.startsWith(month) ? "" : "text-slate/70"}`}
              >
                <span className={`grid size-7 place-items-center rounded-full font-sans text-sm ${day === now ? "bg-navy text-white" : isPicked ? "ring-1 ring-black" : ""}`}>{Number(day.slice(8))}</span>
                {list.slice(0, 2).map((event) => (
                  <span key={event.id} className="flex max-w-full items-center gap-1.5 font-sans text-xs max-sm:justify-center">
                    <Mark kind={event.kind} />
                    <span className="truncate max-sm:hidden">{event.title}</span>
                  </span>
                ))}
                {list.length > 2 && <span className="font-sans text-xs text-slate">{list.length - 2} more</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div aria-live="polite" className="lg:pt-1">
        <p className="font-sans text-sm font-medium text-slate">{fullDate(picked)}</p>
        <div className="mt-4">
          {!ready ? (
            <p className="text-slate">Loading this month.</p>
          ) : loaded.failed ? (
            <p>
              The calendar couldn’t load.{" "}
              <button type="button" onClick={() => location.reload()} className="underline underline-offset-4">
                Try again
              </button>
            </p>
          ) : chosen.length ? (
            chosen.map((event) => <EventDetails key={event.id} event={event} isPast={event.date < now} path="/events/calendar" />)
          ) : (
            <>
              <p>Nothing is scheduled on this day.</p>
              {!exactDays && <p className="mt-3 text-sm leading-normal text-slate">Regular meetings are held in the {schedule}. Each one will appear here once its date is set.</p>}
              {inMonth.length > 0 && (
                <div className="mt-7">
                  <h4 className="font-sans text-sm font-medium">Also this month</h4>
                  <ul className="mt-2 border-b border-hairline">
                    {inMonth.map((event) => (
                      <li key={event.id} className="border-t border-hairline">
                        <button type="button" onClick={() => choose(event.date)} className="flex min-h-11 w-full items-baseline gap-3 py-3 text-left text-sm hover:underline">
                          <span className="w-6 shrink-0 font-sans font-medium">{Number(event.date.slice(8))}</span>
                          {event.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Opens the calendar over the page. */
export function CalendarButton({ variant = "line", label = "View club calendar", ...info }: CalendarInfo & { variant?: "gold" | "line" | "text"; label?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
        className={buttonClass(variant)}
      >
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-label="Club calendar"
        onClose={() => setOpen(false)}
        onClick={(event) => (event.target === event.currentTarget || (event.target as HTMLElement).closest("a")) && close()}
        className="popup tone-light m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-270 overscroll-contain rounded-bar bg-page text-left font-serif text-black"
      >
        <div className="p-5 sm:p-8">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="font-sans text-section font-semibold">Club calendar</h2>
            <button type="button" onClick={close} className={buttonClass("line")}>
              Close
            </button>
          </div>
          {open && <ClubCalendar {...info} />}
        </div>
      </dialog>
    </>
  );
}
