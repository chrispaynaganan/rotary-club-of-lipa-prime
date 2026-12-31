import "server-only";
import { addDays, isRegularMeeting, monthGrid } from "@/lib/dates";
import type { ClubEvent } from "@/lib/events";
import { getContent } from "./content";
import { db, hasDatabase, isMissingTable } from "./db";

export type EventRow = {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  kind: string;
  title: string;
  topic: string;
  speaker: string;
  venue: string;
  agenda: string;
  minutes: string;
  minutes_public: boolean;
  published: boolean;
};

export async function eventRows(from: string, to: string): Promise<EventRow[]> {
  if (!hasDatabase) return [];
  try {
    return await db()<EventRow[]>`
      select id, date::text, start_time, end_time, kind, title, topic, speaker, venue, agenda, minutes, minutes_public, published
      from club.events where date between ${from} and ${to} order by date, start_time`;
  } catch (error) {
    if (isMissingTable(error)) return [];
    throw error;
  }
}

/** Saved events, the club's regular meeting days, and dated projects, for one stretch of days. */
export async function clubEvents(from: string, to: string, { member = false, drafts = false } = {}): Promise<ClubEvent[]> {
  const [rows, { settings, projects }] = await Promise.all([eventRows(from, to), getContent()]);
  const events: ClubEvent[] = rows
    .filter((row) => row.published || drafts)
    .map((row) => {
      const mayRead = member || row.minutes_public;
      return {
        id: row.id,
        date: row.date,
        start: row.start_time,
        end: row.end_time,
        kind: row.kind,
        title: row.published ? row.title : `${row.title} (draft)`,
        topic: row.topic,
        speaker: row.speaker,
        venue: row.venue,
        agenda: row.agenda,
        minutes: mayRead ? row.minutes : "",
        locked: !mayRead && row.minutes !== "",
        href: "",
      };
    });

  const { meeting } = settings;
  const blank = { topic: "", speaker: "", agenda: "", minutes: "", locked: false, href: "" };
  const taken = new Set(rows.filter((row) => row.kind === "Regular meeting").map((row) => row.date));
  for (let day = from; day <= to; day = addDays(day, 1)) {
    if (isRegularMeeting(day, meeting) && !taken.has(day)) {
      events.push({ ...blank, id: `regular-${day}`, date: day, start: meeting.start, end: meeting.end, kind: "Regular meeting", title: "Regular club meeting", venue: meeting.venue });
    }
  }
  for (const project of projects.items) {
    if (project.date >= from && project.date <= to) {
      events.push({ ...blank, id: `project-${project.slug}`, date: project.date, start: "", end: "", kind: "Service project", title: project.title, topic: project.summary, venue: project.place, href: `/service/${project.slug}` });
    }
  }
  return events.sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
}

export function monthEvents(month: string, options?: { member?: boolean; drafts?: boolean }) {
  const days = monthGrid(month);
  return clubEvents(days[0], days.at(-1)!, options);
}
