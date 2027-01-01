"use client";

import { useActionState, useState } from "react";
import type { PageKind } from "@/content/sections";
import { createPage } from "@/server/actions";
import { field, Named, uiButton } from "./kit";

const kinds: { key: PageKind; name: string; about: string }[] = [
  { key: "story", name: "News story", about: "Joins the News list" },
  { key: "project", name: "Project", about: "Joins Projects and the calendar" },
  { key: "page", name: "Page", about: "Anything else" },
];
const layouts = [
  { key: "simple", name: "Title and text", bars: ["h-7 bg-navy/70", "h-2 w-2/3", "h-2 w-1/2"] },
  { key: "event", name: "Event", bars: ["h-7 bg-navy/70", "h-3 bg-navy/40", "h-5 w-1/2", "h-3 w-3/4"] },
  { key: "photos", name: "Photos", bars: ["h-3 w-1/2", "h-7 bg-gold/50", "h-3 bg-navy/40"] },
  { key: "blank", name: "Blank", bars: ["h-2 w-1/2"] },
];

/** Starts a story, a project or a page, then opens it on the canvas. */
export function NewPage({ kind: start = "story", only, onCancel }: { kind?: PageKind; /** The kind is already decided. */ only?: boolean; onCancel?: () => void }) {
  const [kind, setKind] = useState<PageKind>(start);
  const [layout, setLayout] = useState("simple");
  const [result, run, busy] = useActionState(createPage, {});
  return (
    <form action={run} onReset={(event) => event.preventDefault()} className="editor-ui grid gap-5 font-sans text-ui">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="layout" value={layout} />
      {!only && (
        <div role="group" aria-label="What to add" className="grid grid-cols-3 gap-2">
          {kinds.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={kind === item.key}
              onClick={() => setKind(item.key)}
              className="squircle rounded-xl bg-field p-3 text-left ring-azure transition-shadow hover:ring-1 aria-pressed:bg-azure/8 aria-pressed:ring-2"
            >
              <span className="block font-medium">{item.name}</span>
              <span className="mt-0.5 block text-slate">{item.about}</span>
            </button>
          ))}
        </div>
      )}
      <Named label="Title">
        <input
          name="title"
          required
          maxLength={150}
          autoFocus
          autoComplete="off"
          placeholder={{ story: "What happened?", project: "What is the project called?", page: "What is the page about?" }[kind]}
          className={`${field} min-h-10 text-base`}
        />
      </Named>
      {kind === "page" && (
        <div role="group" aria-label="Starting layout" className="grid grid-cols-4 gap-2">
          {layouts.map((item) => (
            <button key={item.key} type="button" aria-pressed={layout === item.key} onClick={() => setLayout(item.key)} className="group text-left">
              <span className="squircle grid aspect-4/5 content-start gap-1.5 rounded-lg bg-field p-2 ring-azure transition-shadow group-hover:ring-1 group-aria-pressed:ring-2">
                {item.bars.map((bar, i) => (
                  <span key={i} className={`block rounded-sm ${bar.includes("bg-") ? "" : "bg-black/20"} ${bar}`} />
                ))}
              </span>
              <span className="mt-1.5 block">{item.name}</span>
            </button>
          ))}
        </div>
      )}
      {result.error && (
        <p role="alert" className="text-red-800">
          {result.error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className={uiButton("quiet")}>
            Cancel
          </button>
        )}
        <button type="submit" disabled={busy} className={`${uiButton("main")} ${only ? "min-h-11 w-full" : ""}`}>
          {busy ? "Opening the page" : "Start writing"}
        </button>
      </div>
    </form>
  );
}
