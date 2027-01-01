"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { kinds, type PageKind, type Section } from "@/content/sections";
import { Icon, IconButton, panel, Sortable, uiButton, type IconName } from "./kit";
import { NewPage } from "./new-page";
import { firstSpot, nameOf, shared, type Chosen, type Draft } from "./state";

export type PageLink = { path: string; name: string; kind: PageKind; state: "live" | "changed" | "draft" };

const groupIcon: Record<string, IconName> = { Openings: "sections", Words: "text", Photos: "photo", Lists: "list", "From the club": "club", "": "sections" };
const row = "squircle flex min-h-8 w-full min-w-0 items-center gap-2 rounded-lg px-2 text-left";

/** Opens another page without leaving the editor. */
function Pages({ pages, path, canEdit, onClose }: { pages: PageLink[]; path: string; canEdit: boolean; onClose: () => void }) {
  const [search, setSearch] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const found = pages.filter((page) => page.name.toLowerCase().includes(search.toLowerCase()));
  const groups = [
    { name: "Pages", list: found.filter((page) => page.kind === "page") },
    { name: "News", list: found.filter((page) => page.kind === "story") },
    { name: "Projects", list: found.filter((page) => page.kind === "project") },
  ];
  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-center gap-1 px-3 pb-2">
        <label className="squircle flex min-h-8 flex-1 items-center gap-2 rounded-lg bg-field px-2.5 focus-within:outline-2 focus-within:outline-azure">
          <Icon name="search" className="size-3.5 text-slate" />
          <input
            autoFocus
            type="search"
            aria-label="Find a page"
            placeholder="Find a page"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => event.key === "Escape" && onClose()}
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate"
          />
        </label>
        {canEdit && <IconButton icon="plus" label="Add a page, story or project" onClick={() => dialog.current?.showModal()} />}
      </div>
      <nav aria-label="Pages" className="min-h-0 overflow-y-auto overscroll-contain px-2 pb-3">
        {groups.map(
          (group) =>
            group.list.length > 0 && (
              <div key={group.name} className="mt-2">
                <h3 className="px-2 py-1 text-slate">{group.name}</h3>
                <ul>
                  {group.list.map((page) => (
                    <li key={page.path}>
                      <Link
                        href={`/admin/editor?page=${encodeURIComponent(page.path)}`}
                        onClick={onClose}
                        aria-current={page.path === path ? "page" : undefined}
                        className={`${row} hover:bg-black/5 aria-[current]:bg-black/8 aria-[current]:font-medium`}
                      >
                        <span className="truncate">{page.name}</span>
                        {page.state !== "live" && <span className="ml-auto shrink-0 text-xs text-slate">{page.state === "draft" ? "Draft" : "Edited"}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ),
        )}
        {found.length === 0 && <p className="px-2 py-4 text-slate">No page has that name.</p>}
      </nav>
      <dialog
        ref={dialog}
        aria-label="Add to the website"
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
        className="popup squircle m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-white shadow-panel"
      >
        <div className="p-6">
          <h2 className="mb-4 font-sans text-lg font-semibold tracking-tight">Add to the website</h2>
          <NewPage kind="page" onCancel={() => dialog.current?.close()} />
        </div>
      </dialog>
    </div>
  );
}

type Props = {
  draft: Draft;
  path: string;
  name: string;
  pages: PageLink[];
  chosen: Chosen;
  canEdit: boolean;
  onChoose: (chosen: Chosen) => void;
  onMove: (from: number, to: number) => void;
  onSection: (id: string, change: Partial<Section>, tag: string) => void;
  onAdd: () => void;
};

/** The page switcher and the page's sections, from top to bottom. */
export function Side({ draft, path, name, pages, chosen, canEdit, onChoose, onMove, onSection, onAdd }: Props) {
  const [open, setOpen] = useState(false);
  const { sections } = draft.page;
  const sharedRow = (id: string) => {
    const item = shared.find((entry) => entry.id === id)!;
    return (
      <button
        type="button"
        aria-current={chosen?.id === id ? "true" : undefined}
        onClick={() => onChoose({ id })}
        className={`${row} pl-6 text-slate hover:bg-black/5 aria-[current]:bg-azure/12 aria-[current]:text-black`}
      >
        <Icon name={id === "header" ? "list" : "sections"} className="size-3.5" />
        {item.name}
      </button>
    );
  };
  return (
    <aside aria-label="Pages and sections" className={`${panel} rise flex max-h-full w-full flex-col md:w-62`}>
      <div className="flex items-center gap-1 p-2">
        <Link href="/admin/content" aria-label="Back to the dashboard" title="Back to the dashboard" className="squircle grid size-8 shrink-0 place-items-center rounded-lg hover:bg-black/7">
          <Icon name="back" />
        </Link>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="squircle flex min-h-8 min-w-0 flex-1 items-center gap-1 rounded-lg px-2 text-left text-sm font-semibold hover:bg-black/7">
          <span className="truncate">{name}</span>
          <Icon name="down" className={`size-3.5 transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      {open ? (
        <Pages pages={pages} path={path} canEdit={canEdit} onClose={() => setOpen(false)} />
      ) : (
        <>
          <div className="flex items-center justify-between border-t border-black/8 py-1.5 pr-2 pl-4">
            <h2 className="font-semibold">Sections</h2>
            {canEdit && <IconButton icon="plus" label="Add a section" onClick={onAdd} />}
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-2 pb-3">
            {sharedRow("header")}
            <Sortable items={sections} keyOf={(section) => section.id} fixed={firstSpot(draft.page)} disabled={!canEdit} onMove={onMove}>
              {(section, _, grip) => (
                <div className={`group/row squircle flex items-center rounded-lg ${chosen?.id === section.id ? "bg-azure/12" : "hover:bg-black/5"}`}>
                  {grip ?? <span className="w-4 shrink-0" />}
                  <button
                    type="button"
                    aria-current={chosen?.id === section.id ? "true" : undefined}
                    onClick={() => onChoose({ id: section.id })}
                    className={`flex min-h-8 min-w-0 flex-1 items-center gap-2 pr-1 pl-2 text-left ${section.hidden ? "text-slate line-through" : ""}`}
                  >
                    <Icon name={groupIcon[kinds[section.type].group]} className="size-3.5 text-slate" />
                    <span className="truncate">{nameOf(section)}</span>
                  </button>
                  {canEdit && grip && (
                    <IconButton
                      icon={section.hidden ? "eyeOff" : "eye"}
                      label={section.hidden ? `Show ${nameOf(section)}` : `Hide ${nameOf(section)}`}
                      className={`size-7 ${section.hidden ? "" : "opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 pointer-coarse:opacity-100"}`}
                      onClick={() => onSection(section.id, { hidden: !section.hidden }, "")}
                    />
                  )}
                </div>
              )}
            </Sortable>
            {sharedRow("strip")}
            {sharedRow("footer")}
            {canEdit && (
              <button type="button" onClick={onAdd} className={`${uiButton()} mt-3 w-full`}>
                <Icon name="plus" className="size-3.5" /> Add a section
              </button>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
