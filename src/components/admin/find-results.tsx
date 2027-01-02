"use client";

import Link from "next/link";
import { useEffect } from "react";
import { findAnything } from "@/server/find";
import { Icon } from "../editor/kit";
import { PageHead } from "./head";
import { Marked, NoMatch, useFind } from "./search";

export const scopeNames: Record<string, string> = { page: "Pages", story: "News", project: "Projects", event: "Calendar", person: "Accounts", setting: "Settings", change: "Changes" };

type Props = { text: string; type: string; onType: (type: string) => void; onEnter: (open: (() => void) | null) => void; onOpen: (href: string) => void; onClear: () => void };

export function FindResults({ text, type, onType, onEnter, onOpen, onClear }: Props) {
  const { list: groups, busy, failed } = useFind(findAnything, [text, type], true);
  const first = busy ? undefined : groups?.flatMap((group) => group.list).find((item) => item.href)?.href;
  useEffect(() => {
    onEnter(first ? () => onOpen(first) : null);
    return () => onEnter(null);
  }, [first, onEnter, onOpen]);

  return (
    <>
      <PageHead
        title={type ? scopeNames[type] : "Everything"}
        action={
          <button type="button" onClick={onClear} className="squircle min-h-11 rounded-xl px-4 text-sm font-medium text-azure transition-colors hover:bg-azure/8">
            Close the search
          </button>
        }
      />
      {failed && !busy ? (
        <p role="alert" className="text-sm text-red-800">
          The search didn’t answer. Check your connection, then type again.
        </p>
      ) : !groups ? (
        <p className="text-sm text-slate">Searching</p>
      ) : groups.length === 0 ? (
        !busy && <NoMatch text={text ? `Nothing matches “${text}”${type ? ` in ${scopeNames[type]}` : ""}.` : "Nothing here yet."} onClear={onClear} />
      ) : (
        <div aria-busy={busy} className={`squircle max-w-240 rounded-2xl bg-white p-2.5 shadow-sm shadow-navy/5 transition-opacity ${busy ? "opacity-60" : ""}`}>
          {groups.map((group) => (
            <section key={group.type} aria-label={scopeNames[group.type]} className="border-t border-hairline py-2 first:border-t-0">
              <div className="flex min-h-9 items-center justify-between px-3">
                <h2 className="text-sm font-semibold">
                  {scopeNames[group.type]} <span className="font-normal text-slate tabular-nums">{group.total}</span>
                </h2>
                {!type && group.total > group.list.length && (
                  <button type="button" onClick={() => onType(group.type)} className="squircle -mr-2 min-h-9 rounded-lg px-2.5 text-sm text-azure transition-colors hover:bg-azure/8">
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
