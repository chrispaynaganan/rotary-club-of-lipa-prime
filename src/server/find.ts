"use server";

import { docs } from "@/content/defaults";
import { can, isStaff, type User } from "@/lib/access";
import { addDays, fullDate, timeRange, today } from "@/lib/dates";
import { missing, type ClubEvent } from "@/lib/events";
import { matches, pageText, snippet } from "@/lib/search";
import { requireArea, requireUser } from "./auth";
import { db } from "./db";
import { clubEvents, eventRows } from "./events";
import { pageEntries } from "./pages";

const eventText = (event: ClubEvent) => [event.title, event.kind, event.topic, event.speaker, event.venue, event.agenda, event.minutes, fullDate(event.date)].join(" ");
/** Why an event was found, when its title doesn't show it. */
const reason = (event: ClubEvent, search: string) =>
  !search || matches(event.title, search) ? event.topic : snippet([event.topic, event.speaker, event.venue, event.agenda, event.minutes].filter(Boolean).join(". "), search) || event.topic;

export type FoundEvent = Pick<ClubEvent, "id" | "date" | "start" | "end" | "kind" | "title"> & { about: string; needs: string };

/** Searches two years back and one year ahead, not only the month on screen. */
export async function findEvents(search: string, show: string): Promise<FoundEvent[]> {
  await requireArea("calendar");
  const date = today();
  const text = String(search).slice(0, 100);
  // Meetings far away aren't late yet, and very old ones won't get minutes any more.
  const [from, to] = show === "needs" ? [addDays(date, -90), addDays(date, 60)] : [addDays(date, -730), addDays(date, 365)];
  const [events, rows] = await Promise.all([clubEvents(from, to, { member: true, drafts: true }), show === "drafts" ? eventRows(from, to) : []]);
  const drafts = new Set(rows.filter((row) => !row.published).map((row) => row.id));
  return events
    .map((event) => ({ event, needs: missing(event, date) }))
    .filter(({ event, needs }) => (show === "needs" ? needs !== "" : show === "drafts" ? drafts.has(event.id) : true) && matches(eventText(event), text))
    .map(({ event, needs }) => ({ id: event.id, date: event.date, start: event.start, end: event.end, kind: event.kind, title: event.title, about: reason(event, text), needs }));
}

export type Found = { type: string; id: string; title: string; about: string; detail: string; href: string };
export type FoundGroup = { type: string; total: number; list: Found[] };

const when = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

async function pagesFor(user: User, search: string): Promise<Found[]> {
  if (!can(user, "content")) return [];
  const state = { live: "", changed: ", with unpublished changes", draft: ", not published yet" };
  return (await pageEntries())
    .map((entry) => ({ entry, text: pageText(entry.page) }))
    .filter(({ entry, text }) => matches(`${entry.name} ${entry.path} ${text}`, search))
    .map(({ entry, text }) => ({
      type: entry.kind,
      id: entry.path,
      title: entry.name,
      about: `${{ page: "Page", story: "News", project: "Project" }[entry.kind]}${state[entry.state]}`,
      detail: search && !matches(entry.name, search) ? snippet(text, search) : "",
      href: `/admin/editor?page=${encodeURIComponent(entry.path)}`,
    }))
    .sort((a, b) => Number(a.detail !== "") - Number(b.detail !== ""));
}

async function eventsFor(user: User, search: string): Promise<Found[]> {
  const mayOpen = can(user, "calendar");
  if (!mayOpen) return [];
  const date = today();
  const events = (await clubEvents(addDays(date, search ? -730 : 0), addDays(date, 365), { member: true, drafts: true })).filter((event) => matches(eventText(event), search));
  // What is next comes first, then the most recent past.
  const next = events.filter((event) => event.date >= date);
  const past = events.filter((event) => event.date < date).reverse();
  return [...next, ...past].map((event) => ({
    type: "event",
    id: event.id,
    title: event.title,
    about: [fullDate(event.date), timeRange(event.start, event.end)].filter(Boolean).join(", "),
    detail: search && !matches(event.title, search) ? reason(event, search) : "",
    href: `/admin/calendar?month=${event.date.slice(0, 7)}&open=${encodeURIComponent(event.id)}`,
  }));
}

/** Searches the whole dashboard, leaving out what this person isn't allowed to see. */
export async function findAnything(search: string, type: string): Promise<FoundGroup[]> {
  const user = await requireUser();
  // The history of changes names people, so only owners can search it.
  if (!isStaff(user)) return [];
  const text = String(search).slice(0, 100).trim();
  const wants = (...types: string[]) => !type || types.includes(type);
  const [pages, events, people, changes] = await Promise.all([
    wants("page", "story", "project") ? pagesFor(user, text) : [],
    wants("event") ? eventsFor(user, text) : [],
    wants("person") && user.owner ? db()<{ id: string; name: string; email: string }[]>`select id, name, email from club.users order by name` : [],
    wants("change") && user.owner ? db()<{ id: string; at: Date; who: string; what: string }[]>`select id::text, at, who, what from club.activity order by id desc limit 500` : [],
  ]);
  const settings = can(user, "content") && !type ? docs : [];
  const all: Found[] = [
    ...pages,
    ...events,
    ...people.filter((item) => matches(`${item.name} ${item.email}`, text)).map((item) => ({ type: "person", id: item.id, title: item.name, about: item.email, detail: "", href: "/admin/people" })),
    ...settings
      .filter((item) => text && matches(`${item.name} ${item.about}`, text))
      .map((item) => ({ type: "setting", id: item.key, title: item.name, about: item.about, detail: "", href: `/admin/content/${item.key}` })),
    ...changes.filter((item) => matches(`${item.what} ${item.who}`, text)).map((item) => ({ type: "change", id: item.id, title: item.what, about: `${item.who}, ${when.format(item.at)}`, detail: "", href: "" })),
  ];
  return ["page", "story", "project", "event", "person", "setting", "change"]
    .filter((key) => !type || key === type)
    .map((key) => {
      const list = all.filter((item) => item.type === key);
      return { type: key, total: list.length, list: list.slice(0, type ? 60 : 4) };
    })
    .filter((group) => group.total > 0);
}
