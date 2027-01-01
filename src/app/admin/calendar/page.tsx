import Link from "next/link";
import { ActionForm, control, Labeled } from "@/components/action-form";
import { DeleteEvent } from "@/components/admin/delete-event";
import { AdminShell, Panel } from "@/components/admin/shell";
import { ButtonLink, buttonClass } from "@/components/ui";
import { can } from "@/lib/access";
import { addMonths, fullDate, isDate, isMonth, monthGrid, monthName, timeRange, today, weekdays } from "@/lib/dates";
import { kinds } from "@/lib/events";
import { saveEvent } from "@/server/actions";
import { requireArea } from "@/server/auth";
import { getContent } from "@/server/content";
import { eventRows, monthEvents, type EventRow } from "@/server/events";

export default async function CalendarAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const get = (name: string) => (typeof query[name] === "string" ? query[name] : "");
  const user = await requireArea("calendar");
  const canEdit = can(user, "calendar", "edit");
  const { settings } = await getContent();
  const month = isMonth(get("month")) ? get("month") : today().slice(0, 7);
  const days = monthGrid(month);
  const [events, rows] = await Promise.all([monthEvents(month, { member: true, drafts: true }), eventRows(days[0], days.at(-1)!)]);

  const chosen = rows.find((row) => row.id === get("event"));
  const date = chosen?.date ?? (isDate(get("date")) ? get("date") : "");
  const isRegular = !chosen && get("regular") === "1";
  const blank: Omit<EventRow, "id"> = {
    date,
    start_time: isRegular ? settings.meeting.start : "",
    end_time: isRegular ? settings.meeting.end : "",
    kind: "Regular meeting",
    title: isRegular ? "Regular club meeting" : "",
    topic: "",
    speaker: "",
    venue: isRegular ? settings.meeting.venue : "",
    agenda: "",
    minutes: "",
    minutes_public: false,
    published: true,
  };
  const form = chosen ?? (date ? blank : null);
  const link = (extra: string) => `/admin/calendar?month=${month}${extra}`;

  return (
    <AdminShell
      user={user}
      title="Calendar"
      intro={canEdit ? "Choose a day to add an event, or choose an event to edit its topic, agenda, and minutes." : "You can see every event here, including drafts."}
      actions={canEdit && <ButtonLink href={link(`&date=${today().startsWith(month) ? today() : `${month}-01`}#event`)}>Add an event</ButtonLink>}
    >
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-sans text-2xl font-semibold tracking-tight">{monthName(month)}</h2>
          <div className="flex gap-2">
            <Link href={`/admin/calendar?month=${addMonths(month, -1)}`} className={buttonClass("line")}>
              Previous
            </Link>
            <Link href={`/admin/calendar?month=${addMonths(month, 1)}`} className={buttonClass("line")}>
              Next
            </Link>
          </div>
        </div>
        {!settings.meeting.weekday && (
          <p className="mt-4 text-sm leading-normal">
            Regular meetings aren’t shown yet because their weekday isn’t set.{" "}
            <Link href="/admin/content/settings" className="underline underline-offset-4">
              Set the meeting day
            </Link>
          </p>
        )}

        <div className="mt-5 overflow-x-auto">
          <div className="min-w-180">
            <div className="grid grid-cols-7 font-sans text-xs text-slate">
              {weekdays.map((name) => (
                <span key={name} className="pb-2 pl-2">
                  {name}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 border-t border-l border-hairline">
              {days.map((day) => (
                <div key={day} className={`relative min-h-26 border-r border-b border-hairline p-2 ${day === date ? "bg-azure/8" : ""} ${day.startsWith(month) ? "" : "text-slate/70"}`}>
                  {canEdit ? (
                    <Link
                      href={link(`&date=${day}#event`)}
                      aria-label={`Add an event on ${fullDate(day)}`}
                      className={`grid size-7 place-items-center rounded-full font-sans text-sm hover:bg-black/8 ${day === today() ? "bg-navy text-white hover:bg-navy" : ""}`}
                    >
                      {Number(day.slice(8))}
                    </Link>
                  ) : (
                    <span className="grid size-7 place-items-center font-sans text-sm">{Number(day.slice(8))}</span>
                  )}
                  <ul className="mt-1 grid gap-1">
                    {events
                      .filter((event) => event.date === day)
                      .map((event) => (
                        <li key={event.id}>
                          <Link
                            href={
                              event.id.startsWith("project-")
                                ? `/admin/editor?page=${encodeURIComponent(event.href)}`
                                : event.id.startsWith("regular-")
                                  ? link(`&date=${day}&regular=1#event`)
                                  : link(`&event=${event.id}#event`)
                            }
                            title={[event.title, timeRange(event.start, event.end)].filter(Boolean).join(", ")}
                            className={`block truncate rounded-md px-2 py-1 font-sans text-xs text-black ${event.id.startsWith("regular-") ? "border border-dashed border-black/40" : "bg-gold/30 hover:bg-gold/50"}`}
                          >
                            {event.title}
                          </Link>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-3 text-sm text-slate">A dashed outline is a regular meeting that comes from your schedule. Choose it to add the topic, agenda, or minutes.</p>
      </Panel>

      {form && (
        <section id="event" className="squircle mt-4 scroll-mt-4 rounded-2xl bg-white p-5 shadow-sm shadow-navy/5 md:p-6">
          <h2 className="font-sans text-2xl font-semibold tracking-tight">{chosen ? chosen.title : isRegular ? "Regular club meeting" : "New event"}</h2>
          <p className="mt-1 mb-7 text-slate">{fullDate(form.date)}</p>
          {get("saved") && (
            <p role="status" className="squircle mb-7 rounded-xl border border-green-800 bg-green-50 px-4 py-3 text-sm text-green-950">
              Saved. The website’s calendar is up to date.
            </p>
          )}
          <fieldset disabled={!canEdit}>
            <ActionForm key={chosen?.id ?? `${date}${isRegular}`} action={saveEvent} button="Save event" disabled={!canEdit}>
              <input type="hidden" name="id" value={chosen?.id ?? ""} />
              <div className="grid gap-5 md:grid-cols-2">
                <Labeled label="Title">
                  <input name="title" required defaultValue={form.title} className={control} />
                </Labeled>
                <Labeled label="Type">
                  <select name="kind" defaultValue={form.kind} className={control}>
                    {kinds.map((kind) => (
                      <option key={kind}>{kind}</option>
                    ))}
                  </select>
                </Labeled>
                <Labeled label="Date">
                  <input name="date" type="date" required defaultValue={form.date} className={control} />
                </Labeled>
                <div className="grid grid-cols-2 gap-4">
                  <Labeled label="Starts">
                    <input name="start" type="time" defaultValue={form.start_time} className={control} />
                  </Labeled>
                  <Labeled label="Ends">
                    <input name="end" type="time" defaultValue={form.end_time} className={control} />
                  </Labeled>
                </div>
                <Labeled label="Venue">
                  <input name="venue" defaultValue={form.venue} className={control} />
                </Labeled>
                <Labeled label="Speaker, if any">
                  <input name="speaker" defaultValue={form.speaker} className={control} />
                </Labeled>
              </div>
              <Labeled label="Topic" hint="Shown to everyone.">
                <textarea name="topic" rows={3} defaultValue={form.topic} className={control} />
              </Labeled>
              <Labeled label="Agenda" hint="Shown to everyone. Put each item on its own line.">
                <textarea name="agenda" rows={6} defaultValue={form.agenda} className={control} />
              </Labeled>
              <Labeled label="Minutes" hint="Only members who sign in can read these, unless you tick the box below.">
                <textarea name="minutes" rows={12} defaultValue={form.minutes} className={control} />
              </Labeled>
              <div>
                <label className="flex min-h-11 items-center gap-3">
                  <input type="checkbox" name="minutes_public" defaultChecked={form.minutes_public} className="size-5 accent-black" />
                  Let everyone read the minutes
                </label>
                <label className="flex min-h-11 items-center gap-3">
                  <input type="checkbox" name="published" defaultChecked={form.published} className="size-5 accent-black" />
                  Show this event on the website
                </label>
              </div>
            </ActionForm>
          </fieldset>
          {chosen && canEdit && <DeleteEvent id={chosen.id} title={chosen.title} />}
        </section>
      )}
    </AdminShell>
  );
}
