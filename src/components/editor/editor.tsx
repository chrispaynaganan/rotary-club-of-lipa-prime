"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fresh, isLead, kinds, nameOfPage, newId, type Page, type PageKind, type Section } from "@/content/sections";
import { pageLinks } from "@/content/links";
import { discardDraft, publishPage, removePage, saveDoc, saveDraft } from "@/server/actions";
import type { Site } from "../sections";
import { Canvas, type CanvasHandle, type Typing } from "./canvas";
import { isShared, SectionPanel, SharedPanel, type Link, type Tab } from "./inspector";
import { Guide, type Step } from "./guide";
import { Group, Icon, IconButton, panel, TextBox, uiButton, uploadPhoto } from "./kit";
import { Library } from "./library";
import { Side, type PageLink } from "./side";
import { devices, firstSpot, getIn, isText, moved, nameOf, setIn, settle, shared, useHistory, type Chosen, type Device, type Draft } from "./state";

export type EditorProps = {
  path: string;
  kind: PageKind;
  page: Page;
  version: number;
  isLive: boolean;
  hasDraft: boolean;
  removable: boolean;
  canEdit: boolean;
  site: Site;
  sharedVersions: { menus: number; contact: number };
  pages: PageLink[];
  history: { id: string; label: string; page: Page }[];
};

const shortcuts = [
  ["Edit words", "Double-click, or Enter"],
  ["Undo and redo", "⌘Z and ⇧⌘Z"],
  ["Duplicate a section", "⌘D"],
  ["Copy and paste a section", "⌘C and ⌘V"],
  ["Delete a section", "Delete"],
  ["Move a section", "⌥↑ and ⌥↓"],
  ["Choose the next section", "↑ and ↓"],
  ["Move around", "Scroll, or Space and drag"],
  ["Zoom", "⌘ and scroll, or + and −"],
  ["Fit to the screen", "1"],
  ["Hide the panels", "⌘\\"],
];

const clock = new Intl.DateTimeFormat("en-PH", { hour: "numeric", minute: "2-digit" });

export function Editor(props: EditorProps) {
  const { path, kind, canEdit, site, pages } = props;
  const { draft, change, undo, redo, canUndo, canRedo } = useHistory({ page: props.page, menus: site.menus, contact: site.contact });
  const { page } = draft;
  const canvas = useRef<CanvasHandle>(null);
  const [chosen, setChosen] = useState<Chosen>(() => (props.isLive || innerWidth < 1024 || !props.page.sections[0] ? null : { id: props.page.sections[0].id }));
  const [typing, setTyping] = useState<Typing>(null);
  const [device, setDevice] = useState<Device>(() => (innerWidth < 768 ? "phone" : "desktop"));
  const [zoom, setZoom] = useState(0.5);
  const [hand, setHand] = useState(false);
  const [drop, setDrop] = useState<number | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const [panels, setPanels] = useState(true);
  const [small] = useState(() => innerWidth < 1024);
  const [sideOpen, setSideOpen] = useState(!small);
  const [help, setHelp] = useState(false);
  const [tab, setTab] = useState<Tab>("content");
  // First steps, remembered in this browser until they are done or closed.
  const [learned, setLearned] = useState<Step[] | null>(() => {
    try {
      const saved = localStorage.getItem("club-first-steps");
      return saved === "closed" ? null : (JSON.parse(saved ?? "[]") as Step[]);
    } catch {
      return [];
    }
  });
  const learn = useCallback((step: Step) => setLearned((old) => (old === null || old.includes(step) ? old : [...old, step])), []);
  useEffect(() => {
    try {
      localStorage.setItem("club-first-steps", learned === null ? "closed" : JSON.stringify(learned));
    } catch {}
  }, [learned]);
  const [note, setNote] = useState<{ text: string; bad?: boolean; see?: boolean } | null>(null);

  const section = page.sections.find((item) => item.id === chosen?.id);

  /* Saving: drafts save by themselves a moment after the last change, one at a time. */
  const [state, setState] = useState<"idle" | "saving" | "failed">("idle");
  const [savedAt, setSavedAt] = useState("");
  const [isLive, setIsLive] = useState(props.isLive);
  const [hasDraft, setHasDraft] = useState(props.hasDraft || !props.isLive);
  const [publishing, setPublishing] = useState(false);
  const version = useRef(props.version);
  const versions = useRef(props.sharedVersions);
  const queue = useRef(Promise.resolve());
  const savedPage = useRef(props.page);
  const [lastSaved, setLastSaved] = useState(props.page);
  const [published, setPublished] = useState<Pick<Draft, "menus" | "contact">>({ menus: site.menus, contact: site.contact });
  const sharedChanged = draft.menus !== published.menus || draft.contact !== published.contact;

  const store = useCallback(
    (next: Page) => {
      queue.current = queue.current.then(async () => {
        if (savedPage.current === next) return;
        setState("saving");
        const answer = await saveDraft(path, next, version.current).catch(() => ({ error: "Your changes couldn’t be saved. Check your connection; they will be kept here." }) as Awaited<ReturnType<typeof saveDraft>>);
        if (answer.version === undefined) {
          setState("failed");
          setNote({ text: answer.error ?? "Your changes couldn’t be saved.", bad: true });
          return;
        }
        version.current = answer.version;
        savedPage.current = next;
        setLastSaved(next);
        setHasDraft(true);
        setSavedAt(clock.format(new Date()));
        setState("idle");
      });
      return queue.current;
    },
    [path],
  );

  useEffect(() => {
    if (!canEdit || page === savedPage.current) return;
    const timer = setTimeout(() => store(page), 1200);
    return () => clearTimeout(timer);
  }, [page, canEdit, store]);

  const waiting = page !== lastSaved;
  const unsaved = waiting || sharedChanged;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [unsaved]);

  useEffect(() => {
    if (!note || note.bad) return;
    const timer = setTimeout(() => setNote(null), note.see ? 12000 : 4000);
    return () => clearTimeout(timer);
  }, [note]);

  async function publish() {
    setPublishing(true);
    setNote(null);
    await queue.current;
    const now = draft;
    try {
      for (const key of ["menus", "contact"] as const) {
        if (now[key] === published[key]) continue;
        const answer = await saveDoc(key, now[key], versions.current[key]);
        if (answer.version === undefined) throw new Error(answer.error);
        versions.current = { ...versions.current, [key]: answer.version };
        setPublished((old) => ({ ...old, [key]: now[key] }));
      }
      if (hasDraft || now.page !== savedPage.current) {
        const answer = await publishPage(path, now.page, version.current);
        if (answer.version === undefined) throw new Error(answer.error);
        version.current = answer.version;
        savedPage.current = now.page;
        setLastSaved(now.page);
        setSavedAt("");
        setIsLive(true);
        setHasDraft(false);
      }
      setState("idle");
      learn("publish");
      setNote({ text: "Published. Visitors can see it now.", see: true });
    } catch (error) {
      setNote({ text: (error as Error).message || "The page couldn’t be published. Check your connection and try again.", bad: true });
    }
    setPublishing(false);
  }

  /* Changing the page */
  const edit = useCallback(
    (update: (page: Page) => Page, tag = "") => {
      if (!canEdit) return;
      change((now) => ({ ...now, page: update(now.page) }), tag);
    },
    [canEdit, change],
  );
  const onSection = useCallback((id: string, part: Partial<Section>, tag: string) => edit((old) => ({ ...old, sections: old.sections.map((item) => (item.id === id ? { ...item, ...part } : item)) }), tag), [edit]);
  const onText = useCallback(
    (id: string, at: string, value: string) => {
      learn("words");
      edit((old) => ({ ...old, sections: old.sections.map((item) => (item.id === id ? setIn(item, at, value) : item)) }), `${id}.${at}`);
    },
    [edit, learn],
  );
  const onMove = useCallback(
    (from: number, to: number) => {
      if (to === from || to === from + 1) return;
      edit((old) => (from < firstSpot(old) || to < firstSpot(old) || to > old.sections.length ? old : { ...old, sections: settle(old.sections, moved(old.sections, from, to)) }));
    },
    [edit],
  );

  function choose(next: Chosen, show = false) {
    setChosen(next);
    setTyping(null);
    if (next?.at) setTab("content");
    if (small && next) setSideOpen(false);
    if (show && next) requestAnimationFrame(() => canvas.current?.show(next.id));
  }
  function insert(item: Section, index: number) {
    const at = Math.max(firstSpot(page), Math.min(index, page.sections.length));
    edit((old) => ({ ...old, sections: settle(old.sections, old.sections.toSpliced(at, 0, item)) }));
    setAdding(null);
    learn("section");
    choose({ id: item.id }, true);
  }
  const duplicate = (id: string) => {
    const index = page.sections.findIndex((item) => item.id === id);
    if (index >= firstSpot(page)) insert({ ...structuredClone(page.sections[index]), id: newId(), anchor: "" }, index + 1);
  };
  function remove(id: string) {
    const index = page.sections.findIndex((item) => item.id === id);
    if (index < firstSpot(page)) return;
    edit((old) => ({
      ...old,
      sections: settle(
        old.sections,
        old.sections.filter((item) => item.id !== id),
      ),
    }));
    const next = page.sections[index + 1] ?? page.sections[index - 1];
    setChosen(next ? { id: next.id } : null);
    setNote({ text: `${kinds[page.sections[index].type].name} deleted. Undo brings it back.` });
  }
  const openLibrary = (index?: number) => {
    const at = page.sections.findIndex((item) => item.id === chosen?.id);
    setAdding(index ?? (at === -1 ? page.sections.length : at + 1));
    if (small) setSideOpen(false);
  };
  async function dropPhoto(id: string, at: string, file: File) {
    const target = page.sections.find((item) => item.id === id);
    const photo = target && at.endsWith("photo") && typeof getIn(target, at) === "object";
    if (!target || !photo || (at === "photo" && !kinds[target.type].fields.includes("photo"))) return setNote({ text: "Drop the photo on a section that shows one.", bad: false });
    setNote({ text: "Uploading the photo" });
    try {
      onSection(id, setIn(target, at, { src: await uploadPhoto(file), alt: "", focus: 50, x: 50 }), "");
      setChosen({ id, at });
      setNote({ text: "Photo added. Describe it in the panel for people who can’t see it." });
    } catch (error) {
      setNote({ text: (error as Error).message, bad: true });
    }
  }

  /* Keyboard: the same keys work over the page and around it. */
  function onKey(event: KeyboardEvent) {
    const target = event.target as Element | null;
    if (target?.closest?.("input, textarea, select, [contenteditable], dialog[open]")) return;
    const command = event.metaKey || event.ctrlKey;
    const key = event.key.toLowerCase();
    const index = page.sections.findIndex((item) => item.id === chosen?.id);
    const run = (action: () => void) => {
      event.preventDefault();
      action();
    };
    if (command && key === "z") return run(event.shiftKey ? redo : undo);
    if (command && key === "y") return run(redo);
    if (command && key === "s") return run(() => void store(page));
    if (command && key === "\\") return run(() => setPanels(!panels));
    if (command && (key === "=" || key === "+")) return run(() => canvas.current?.zoomBy(1.25));
    if (command && key === "-") return run(() => canvas.current?.zoomBy(0.8));
    if (command && key === "0") return run(() => canvas.current?.zoomTo(1));
    if (command && key === "d" && section) return run(() => duplicate(section.id));
    if (command && key === "c" && section && !isLead(section) && !getSelection()?.toString()) {
      try {
        localStorage.setItem("club-section", JSON.stringify(section));
        setNote({ text: "Section copied. Paste it here or on another page." });
      } catch {}
      return;
    }
    if (command && key === "v" && canEdit) {
      try {
        const copied = JSON.parse(localStorage.getItem("club-section") ?? "null") as Section | null;
        if (copied && Object.hasOwn(kinds, copied.type)) run(() => insert({ ...fresh(copied.type), ...copied, id: newId(), anchor: "" }, index === -1 ? page.sections.length : index + 1));
      } catch {}
      return;
    }
    if (command || target?.closest?.("button, a, [role=switch]")) return;
    if (key === "escape") return run(() => (adding !== null ? setAdding(null) : help ? setHelp(false) : choose(null)));
    if (key === "1") return run(() => canvas.current?.fit());
    if (key === "+" || key === "=") return run(() => canvas.current?.zoomBy(1.25));
    if (key === "-") return run(() => canvas.current?.zoomBy(0.8));
    if (key === "h") return run(() => setHand(true));
    if (key === "v") return run(() => setHand(false));
    if (index === -1) return;
    if ((key === "delete" || key === "backspace") && canEdit) return run(() => remove(chosen!.id));
    if (event.altKey && key === "arrowup") return run(() => onMove(index, index - 1));
    if (event.altKey && key === "arrowdown") return run(() => onMove(index, index + 2));
    const next = page.sections[index + (key === "arrowdown" ? 1 : key === "arrowup" ? -1 : 0)];
    if ((key === "arrowdown" || key === "arrowup") && next) return run(() => choose({ id: next.id }, true));
    if (key === "enter" && canEdit && section) {
      const at = isText(chosen?.at) ? chosen!.at! : kinds[section.type].fields.includes("title") ? "title" : "text";
      return run(() => {
        setChosen({ id: section.id, at });
        setTyping({ frame: device === "all" ? "desktop" : device, id: section.id, at });
      });
    }
  }
  const keyRef = useRef(onKey);
  useEffect(() => {
    keyRef.current = onKey;
  });
  const sendKey = useCallback((event: KeyboardEvent) => keyRef.current(event), []);
  useEffect(() => {
    addEventListener("keydown", sendKey);
    return () => removeEventListener("keydown", sendKey);
  }, [sendKey]);

  const links: Link[] = useMemo(
    () => [...page.sections.filter((item) => item.anchor).map((item) => ({ href: `#${item.anchor}`, name: `This page: ${nameOf(item)}` })), ...pageLinks(pages, site.settings.email)],
    [page.sections, pages, site.settings.email],
  );

  const name = nameOfPage(path, kind === "page" ? page : { ...page, title: page.sections[0].title });
  const status = state === "failed" ? "Not saved" : waiting || state === "saving" ? "Saving" : !isLive || hasDraft || unsaved ? "Waiting to publish" : "Live now";
  const canPublish = canEdit && !publishing && (hasDraft || unsaved);
  const inspector = panels && (!small || (chosen !== null && !sideOpen)) && adding === null;
  // The canvas centers the page in the space the panels leave free, as they are when the editor opens.
  const [inset] = useState(() => (small ? { left: 0, right: 0 } : { left: 312, right: 312 }));

  const settings = (
    <>
      <div className="flex min-h-11 items-center justify-between gap-2 py-1.5 pr-2 pl-4">
        <h2 className="truncate text-sm font-semibold">{section ? kinds[section.type].name : (shared.find((item) => item.id === chosen?.id)?.name ?? "Page settings")}</h2>
        {chosen && <IconButton icon="close" label="Close, and show page settings" onClick={() => choose(null)} />}
      </div>
      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain select-text">
        <fieldset disabled={!canEdit} className="min-w-0 pb-3">
          {section ? (
            <SectionPanel key={section.id} tab={tab} onTab={setTab} section={section} chosen={chosen} links={links} change={(part, tag = "") => onSection(section.id, part, tag && `${section.id}.${tag}`)} />
          ) : isShared(chosen?.id) ? (
            <SharedPanel key={chosen!.id} id={chosen!.id} draft={draft} links={links} canEdit={canEdit} onChange={(part, tag) => change((now) => ({ ...now, ...part }), tag)} />
          ) : (
            <>
              <Group title="Name and description">
                {path !== "/" && kind === "page" && <TextBox label="Page name, shown in the browser tab" value={page.title} onChange={(title) => edit((old) => ({ ...old, title }), "page.title")} />}
                <TextBox lines label="Description, shown when the page is shared or found in a search" value={page.description} onChange={(description) => edit((old) => ({ ...old, description }), "page.description")} />
                <p className="text-slate">
                  Address: <span className="break-all text-black">{path}</span>
                </p>
              </Group>
              <Group title="How to edit">
                <p className="text-slate">Choose anything on the page to change it here. Double-click words to type over them. Drop a photo from your computer on a picture to replace it.</p>
                <p className="text-slate">Your changes are kept as a draft until you publish.</p>
              </Group>
              {props.history.length > 0 && (
                <Group title="Earlier versions">
                  <ul className="-mx-2">
                    {props.history.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className="squircle min-h-8 w-full rounded-lg px-2 py-1.5 text-left hover:bg-black/5"
                          onClick={() => {
                            edit(() => item.page);
                            setNote({ text: "That version is loaded as a draft. Publish to use it, or undo." });
                          }}
                        >
                          {item.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </Group>
              )}
              {canEdit && ((isLive && hasDraft) || props.removable) && (
                <Group title="Start over">
                  {isLive && hasDraft && (
                    <button
                      type="button"
                      className={`${uiButton()} justify-self-start`}
                      onClick={async () => {
                        if (!confirm("Go back to the published version? Your draft of this page will be lost.")) return;
                        await queue.current;
                        await discardDraft(path);
                        location.reload();
                      }}
                    >
                      Discard this draft
                    </button>
                  )}
                  {props.removable && (
                    <form action={removePage} onSubmit={(event) => !confirm(`Remove “${name}” from the website? This can’t be undone.`) && event.preventDefault()}>
                      <input type="hidden" name="path" value={path} />
                      <button type="submit" className={`${uiButton()} text-red-800`}>
                        Remove this {kind}
                      </button>
                    </form>
                  )}
                </Group>
              )}
            </>
          )}
        </fieldset>
      </div>
    </>
  );

  return (
    <div className="editor-ui fixed inset-0 overflow-hidden bg-desk font-sans text-ui select-none">
      <h1 className="sr-only">Editing {name}</h1>
      <Canvas
        ref={canvas}
        draft={draft}
        site={site}
        path={path}
        device={device}
        chosen={chosen}
        typing={typing}
        canEdit={canEdit}
        hand={hand}
        drop={drop}
        inset={inset}
        onZoom={setZoom}
        onChoose={(next) => {
          setAdding(null);
          choose(next);
        }}
        onType={setTyping}
        onText={onText}
        onSection={onSection}
        onMove={onMove}
        onDrop={setDrop}
        onAdd={openLibrary}
        onDuplicate={duplicate}
        onRemove={remove}
        onPhoto={dropPhoto}
        onKey={sendKey}
      />

      {/* Left: pages and sections, or the library while adding */}
      <div className="pointer-events-none absolute inset-y-3 left-3 flex max-w-[calc(100%-1.5rem)] items-start max-md:right-3 max-md:bottom-18 *:pointer-events-auto">
        {adding !== null ? (
          <Library
            site={site}
            onClose={() => setAdding(null)}
            onAdd={(type) => insert(fresh(type), adding)}
            onDrag={(_, x, y) => setDrop(canvas.current?.spotAt(x, y) ?? null)}
            onDrop={(type) => {
              if (drop !== null) insert(fresh(type), drop);
              setDrop(null);
            }}
          />
        ) : panels && sideOpen ? (
          <div className="flex max-h-full min-h-0 w-full flex-col gap-2 md:w-72">
            <Side draft={draft} path={path} name={name} pages={pages} chosen={chosen} canEdit={canEdit} onChoose={(next) => choose(next, true)} onMove={onMove} onSection={onSection} onAdd={() => openLibrary()} />
            {learned && canEdit && !small && <Guide done={learned} onClose={() => setLearned(null)} />}
          </div>
        ) : (
          <div className={`${panel} flex p-1`}>
            <IconButton
              icon="pages"
              label="Show pages and sections"
              onClick={() => {
                setPanels(true);
                setSideOpen(true);
              }}
            />
          </div>
        )}
      </div>

      {/* Right: publishing and settings */}
      <div className={`pointer-events-none absolute top-3 right-3 flex w-72 flex-col items-end gap-2 *:pointer-events-auto ${small ? "" : "bottom-3"}`}>
        {!(small && (sideOpen || adding !== null)) && (
          <div className={`${panel} p-1.5 ${small ? "" : "w-full"}`}>
            <div className="flex items-center gap-1">
              {canEdit ? (
                <>
                  <IconButton icon="undo" label="Undo" disabled={!canUndo} onClick={undo} />
                  <IconButton icon="redo" label="Redo" disabled={!canRedo} onClick={redo} />
                  <a href={`/preview${path === "/" ? "" : path}`} target="_blank" rel="noreferrer" className={`${uiButton("quiet")} ml-auto px-2`} onClick={() => void store(page)}>
                    Preview
                  </a>
                  <button type="button" disabled={!canPublish} onClick={publish} className={uiButton("main")}>
                    {publishing ? "Publishing" : "Publish"}
                  </button>
                </>
              ) : (
                <p className="px-2.5 py-1.5 text-slate">You can look around here. Ask an owner if you need to edit.</p>
              )}
            </div>
            {canEdit && (
              <p role="status" title={savedAt ? `Your draft was saved at ${savedAt}` : undefined} className={`flex items-center gap-1.5 px-2 pt-1.5 pb-1 ${state === "failed" ? "text-red-800" : "text-slate"}`}>
                <Icon name={status === "Live now" ? "check" : "history"} className={`size-3.5 ${status === "Live now" ? "text-azure" : ""}`} />
                {status}
              </p>
            )}
          </div>
        )}
        {inspector && !small && (
          <aside aria-label="Settings" className={`${panel} flex min-h-0 w-full flex-1 flex-col`}>
            {settings}
          </aside>
        )}
      </div>
      {inspector && small && (
        <aside aria-label="Settings" className={`${panel} rise absolute inset-x-3 bottom-18 flex max-h-2/5 flex-col md:left-auto md:w-80`}>
          {settings}
        </aside>
      )}

      {/* Bottom: tools, screen sizes and zoom */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-center gap-2 *:pointer-events-auto">
        {note && (
          <div role={note.bad ? "alert" : "status"} className={`rise squircle flex max-w-md items-center gap-3 rounded-xl px-4 py-2 text-white shadow-panel ${note.bad ? "bg-red-900" : "bg-black"}`}>
            {note.text}
            {note.see && (
              <a href={path} target="_blank" rel="noreferrer" className="squircle -mr-1.5 rounded-lg px-2.5 py-1 font-medium text-gold hover:bg-white/12">
                See it
              </a>
            )}
            {note.bad && (
              <button type="button" aria-label="Dismiss" onClick={() => setNote(null)} className="-mr-1.5 grid size-7 place-items-center rounded-md hover:bg-white/15">
                <Icon name="close" />
              </button>
            )}
          </div>
        )}
        {help && (
          <div role="dialog" aria-label="Keyboard shortcuts" className={`${panel} rise grid w-88 max-w-full gap-1.5 p-4`}>
            <h2 className="mb-1 font-semibold">Keyboard shortcuts</h2>
            {shortcuts.map(([what, keys]) => (
              <p key={what} className="flex justify-between gap-4">
                <span>{what}</span>
                <span className="text-right text-slate">{keys}</span>
              </p>
            ))}
            <p className="mt-1 text-slate">On Windows, use Ctrl for ⌘ and Alt for ⌥.</p>
            {learned === null && canEdit && (
              <button type="button" onClick={() => setLearned([])} className={`${uiButton()} mt-1 justify-self-start`}>
                Show the first steps again
              </button>
            )}
          </div>
        )}
        <div role="toolbar" aria-label="Canvas tools" className={`${panel} flex items-center gap-0.5 p-1.5`}>
          <span className="hidden gap-0.5 md:flex">
            <IconButton icon="cursor" label="Select (V)" active={!hand} onClick={() => setHand(false)} />
            <IconButton icon="hand" label="Move around (H)" active={hand} onClick={() => setHand(true)} />
            <span aria-hidden className="mx-1.5 my-1 w-px bg-black/12" />
          </span>
          {canEdit && (
            <>
              <IconButton icon="plus" label="Add a section" active={adding !== null} onClick={() => (adding === null ? openLibrary() : setAdding(null))} />
              <span aria-hidden className="mx-1.5 h-6 w-px bg-black/12" />
            </>
          )}
          {devices.map((item) => (
            <IconButton
              key={item.key}
              icon={item.icon}
              label={`${item.name} view`}
              active={device === item.key}
              onClick={() => {
                setDevice(item.key);
                if (item.key === "phone") learn("phone");
              }}
            />
          ))}
          <IconButton
            icon="all"
            label="All three side by side"
            active={device === "all"}
            className="max-md:hidden"
            onClick={() => {
              setDevice("all");
              learn("phone");
            }}
          />
          <span aria-hidden className="mx-1.5 h-6 w-px bg-black/12" />
          <IconButton icon="minus" label="Zoom out" onClick={() => canvas.current?.zoomBy(0.8)} />
          <button
            type="button"
            title="Fit to the screen"
            aria-label={`Zoom is ${Math.round(zoom * 100)}%. Fit to the screen`}
            onClick={() => canvas.current?.fit()}
            className="squircle h-8 w-12 rounded-lg text-center tabular-nums hover:bg-black/7"
          >
            {Math.round(zoom * 100)}%
          </button>
          <IconButton icon="plus" label="Zoom in" onClick={() => canvas.current?.zoomBy(1.25)} />
          <IconButton icon="help" label="Keyboard shortcuts" active={help} className="max-md:hidden" onClick={() => setHelp(!help)} />
        </div>
      </div>
    </div>
  );
}
