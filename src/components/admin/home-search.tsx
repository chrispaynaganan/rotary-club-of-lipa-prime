"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { findAnything } from "@/server/find";
import { Icon } from "../editor/kit";
import { Filter, Marked, NoMatch, SearchBar, useAddress, useFind } from "./search";

const names: Record<string, string> = { page: "Pages", story: "News", project: "Projects", event: "Calendar", person: "People", setting: "Settings", change: "Recent changes" };

/** Searches the whole dashboard. While it does, the results stand in for the rest of Home. */
export function HomeSearch({ types, children }: { types: string[]; children: ReactNode }) {
  const router = useRouter();
  const query = useSearchParams();
  const [search, setSearch] = useState(query.get("q") ?? "");
  const [type, setType] = useState(types.includes(query.get("type") ?? "") ? query.get("type")! : "");
  useAddress({ q: search, type });
  const text = search.trim();
  const on = Boolean(text || type);
  const { list: groups, busy, failed } = useFind(findAnything, [text, type], on);
  const first = groups?.flatMap((group) => group.list).find((item) => item.href);
  function clear() {
    setSearch("");
    setType("");
  }

  return (
    <>
      <div role="search" className="mb-4 flex gap-2.5">
        <SearchBar label="Search pages, news, events and more" value={search} onChange={setSearch} busy={busy} onEnter={() => on && !busy && first && router.push(first.href)} className="min-w-0 flex-1" />
        <Filter label="Search in" value={type} options={[{ value: "", label: "Everything" }, ...types.map((value) => ({ value, label: names[value] }))]} onChange={setType} />
      </div>
      <p aria-live="polite" className="sr-only">
        {on && !busy && groups ? `${groups.reduce((sum, group) => sum + group.total, 0)} found` : ""}
      </p>
      {!on ? (
        children
      ) : failed && !busy ? (
        <p role="alert" className="text-sm text-red-800">
          The search didn’t answer. Check your connection, then type again.
        </p>
      ) : !groups ? (
        <p className="text-sm text-slate">Searching</p>
      ) : groups.length === 0 ? (
        !busy && <NoMatch text={text ? `Nothing matches “${text}”${type ? ` in ${names[type]}` : ""}.` : "Nothing here yet."} onClear={clear} />
      ) : (
        <div aria-busy={busy} className={`squircle rounded-2xl bg-white p-2.5 shadow-sm shadow-navy/5 transition-opacity ${busy ? "opacity-60" : ""}`}>
          {groups.map((group) => (
            <section key={group.type} aria-label={names[group.type]} className="border-t border-hairline py-2 first:border-t-0">
              <div className="flex min-h-9 items-center justify-between px-3">
                <h2 className="text-sm font-semibold">
                  {names[group.type]} <span className="font-normal text-slate tabular-nums">{group.total}</span>
                </h2>
                {!type && group.total > group.list.length && (
                  <button type="button" onClick={() => setType(group.type)} className="squircle -mr-2 min-h-9 rounded-lg px-2.5 text-sm text-azure transition-colors hover:bg-azure/8">
                    Show all {group.total}
                  </button>
                )}
              </div>
              <ul>
                {group.list.map((item) => {
                  const body = (
                    <>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">
                          <Marked text={item.title} search={text} />
                        </span>
                        <span className="line-clamp-2 text-sm text-slate">
                          <Marked text={item.detail || item.about} search={text} />
                        </span>
                      </span>
                      {item.href && <Icon name="right" className="size-4 shrink-0 text-slate" />}
                    </>
                  );
                  return (
                    <li key={item.id}>
                      {item.href ? (
                        <Link href={item.href} className="squircle flex min-h-13 items-center justify-between gap-4 rounded-xl px-3 py-2 transition-colors hover:bg-black/4">
                          {body}
                        </Link>
                      ) : (
                        <div className="px-3 py-2">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
              {type && group.total > group.list.length && <p className="px-3 py-2 text-sm text-slate">Showing the first {group.list.length}. Type a word to narrow it down.</p>}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
