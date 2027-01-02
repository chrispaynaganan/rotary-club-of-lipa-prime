"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { PageKind } from "@/content/sections";
import { matches, snippet } from "@/lib/search";
import type { Option } from "./pick";
import { Filter, Marked, NoMatch, SearchBar, useAddress } from "./search";

export type Entry = {
  path: string;
  name: string;
  state: "live" | "changed" | "draft";
  about: string;
  text: string;
  /** Category, area of focus, or part of the site. */ group: string;
  date: string;
  saved: number;
  thumb: ReactNode;
};

const words = {
  page: { many: "pages", search: "Search pages and the words on them", group: "Part of the site", any: "All parts of the site" },
  story: { many: "stories", search: "Search news by title or text", group: "Kind", any: "All kinds" },
  project: { many: "projects", search: "Search projects by title, place or text", group: "Area of focus", any: "All areas of focus" },
};
const states: Record<Entry["state"], string> = { live: "On the website", changed: "Unpublished changes", draft: "Not published" };

export function ContentList({ kind, entries, today }: { kind: PageKind; entries: Entry[]; today: string }) {
  const router = useRouter();
  const query = useSearchParams();
  const first = (key: string) => query.get(key) ?? "";
  const [search, setSearch] = useState(first("q"));
  const [group, setGroup] = useState(first("group"));
  const [state, setState] = useState(first("state"));
  const [time, setTime] = useState(first("time"));
  const [sort, setSort] = useState(first("sort"));
  useAddress({ q: search, group, state, time, sort });
  const word = words[kind];

  const timeOf = (entry: Entry) => (kind === "project" ? (!entry.date ? "none" : entry.date >= today ? "next" : "past") : entry.date.slice(0, 4));
  /** Says how many each choice would leave, counting the other filters too. */
  const keep = (entry: Entry, skip = "") =>
    matches(`${entry.name} ${entry.about} ${entry.text}`, search) &&
    (skip === "group" || !group || entry.group === group) &&
    (skip === "state" || !state || entry.state === state) &&
    (skip === "time" || !time || timeOf(entry) === time);
  const options = (key: string, any: string, of: (entry: Entry) => string, names?: Record<string, string>): Option[] => {
    const left = entries.filter((entry) => keep(entry, key));
    const values = names ? Object.keys(names) : [...new Set(entries.map(of).filter(Boolean))];
    return [{ value: "", label: any }, ...values.map((value) => ({ value, label: names?.[value] ?? value, count: left.filter((entry) => of(entry) === value).length }))];
  };
  const groups = options("group", word.any, (entry) => entry.group);
  const times = options("time", kind === "project" ? "Any date" : "Any year", timeOf, kind === "project" ? { next: "Coming up", past: "Done", none: "No date yet" } : undefined);
  const sorts: Option[] =
    kind === "page"
      ? [
          { value: "", label: "In website order" },
          { value: "edited", label: "Last edited first" },
          { value: "name", label: "A to Z" },
        ]
      : [
          { value: "", label: "Newest first" },
          { value: "old", label: "Oldest first" },
          { value: "name", label: "A to Z" },
        ];

  const shown = entries.filter((entry) => keep(entry));
  if (sort === "name") shown.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "edited") shown.sort((a, b) => b.saved - a.saved);
  // Undated ones stay at the end either way.
  if (sort === "old") shown.sort((a, b) => (a.date || "9").localeCompare(b.date || "9"));
  // A match in the title is more likely the one you meant.
  if (search.trim() && !sort) shown.sort((a, b) => Number(matches(b.name, search)) - Number(matches(a.name, search)));
  const on = Boolean(search || group || state || time);
  const open = (path: string) => `/admin/editor?page=${encodeURIComponent(path)}`;
  function clear() {
    setSearch("");
    setGroup("");
    setState("");
    setTime("");
  }

  return (
    <>
      <div className="mb-5 flex flex-col gap-2.5 xl:flex-row xl:items-center">
        <SearchBar label={word.search} value={search} onChange={setSearch} onEnter={() => on && shown[0] && router.push(open(shown[0].path))} className="xl:flex-1" />
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 *:shrink-0 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:p-0">
          {groups.length > 2 && <Filter label={word.group} value={group} options={groups} onChange={setGroup} />}
          <Filter label="Status" value={state} options={options("state", "Any status", (entry) => entry.state, states)} onChange={setState} />
          {kind !== "page" && times.length > 2 && <Filter label={kind === "project" ? "Date" : "Year"} value={time} options={times} onChange={setTime} />}
          <Filter label="Order" value={sort} options={sorts} onChange={setSort} />
        </div>
      </div>
      <p aria-live="polite" className={on ? "mb-4 flex items-center gap-2 text-sm text-slate" : "sr-only"}>
        {on ? `${shown.length} of ${entries.length} ${word.many}` : `${entries.length} ${word.many}`}
        {on && shown.length > 0 && (
          <button type="button" onClick={clear} className="squircle min-h-8 rounded-lg px-2 font-medium text-azure transition-colors hover:bg-azure/8">
            Clear
          </button>
        )}
      </p>

      <ul className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-3 sm:gap-y-5 xl:grid-cols-5">
        {shown.map((entry) => {
          const inside = search.trim() && !matches(`${entry.name} ${entry.about}`, search) ? snippet(entry.text, search) : "";
          return (
            <li key={entry.path} className="group relative max-sm:flex max-sm:min-h-14 max-sm:items-center max-sm:gap-3.5">
              {entry.thumb}
              <div className="min-w-0 flex-1 text-sm">
                <span className="flex items-baseline justify-between gap-2 sm:mt-2.5">
                  <Link href={open(entry.path)} className="truncate font-medium after:absolute after:inset-0">
                    <Marked text={entry.name} search={search} />
                  </Link>
                  {entry.state !== "live" && <span className="squircle shrink-0 rounded-md bg-gold/20 px-1.5 py-0.5 text-xs text-gold-ink">{entry.state === "draft" ? "Not published" : "Changed"}</span>}
                </span>
                <span className={inside ? "line-clamp-2 text-slate" : "block truncate text-slate"}>
                  <Marked text={inside || entry.about} search={search} />
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      {shown.length === 0 &&
        (entries.length === 0 ? (
          <p className="text-slate">Nothing here yet.</p>
        ) : (
          <NoMatch text={search.trim() ? `No ${word.many} match “${search.trim()}”${group || state || time ? " with these filters" : ""}.` : `No ${word.many} fit these filters.`} onClear={clear} />
        ))}
    </>
  );
}
