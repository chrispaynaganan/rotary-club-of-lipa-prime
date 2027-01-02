"use client";

import { useState } from "react";
import type { Content } from "@/content/defaults";
import type { PageLink } from "@/content/links";
import { Icon, Sortable } from "../editor/kit";
import { moved } from "../editor/state";
import { Editable, Row, type FormField } from "./edit";
import { Tags } from "./pick";

type Menus = Content["menus"];
type Contact = Content["contact"];
type LabeledLink = { label: string; href: string };
/** Both boards work in Settings, where a change saves itself, and in the page editor, where it waits for Publish. */
type Board<T> = { value: T; onChange: (change: Partial<T>, message?: string) => void; links: PageLink[]; disabled?: boolean };

const replaced = <T,>(list: T[], at: number, item: T) => list.map((old, i) => (i === at ? item : old));
const without = <T,>(list: T[], at: number) => list.filter((_, i) => i !== at);

const linkFields = (links: PageLink[]): FormField[] => [
  { key: "label", label: "Words in the menu", required: true, placeholder: "For example, Our projects" },
  { key: "href", label: "Opens", kind: "link", links, required: true },
];
export const addLook = "squircle inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-azure transition-colors enabled:hover:bg-azure/8 aria-expanded:bg-azure/12";

export function MainMenu({ value, onChange, links, disabled }: Board<Menus>) {
  const list = value.main;
  const set = (main: LabeledLink[], message?: string) => onChange({ main }, message);
  return (
    <div className="flex flex-wrap items-center gap-2 px-4 pt-1 pb-4">
      <Sortable flow className="contents" items={list} keyOf={(item, i) => `${item.href}${i}`} disabled={disabled || list.length < 2} onMove={(from, to) => set(moved(list, from, to), `${list[from].label} moved.`)}>
        {(item, i, grip) => (
          <div className="squircle flex items-center rounded-xl border border-hairline bg-white pl-1.5 transition-colors hover:border-black/40 has-aria-expanded:hover:border-azure">
            {grip}
            <Editable
              label={`${item.label}. Change`}
              className="squircle min-h-10 rounded-xl pr-3.5 pl-1.5 text-sm font-medium aria-expanded:text-azure"
              disabled={disabled}
              fields={linkFields(links)}
              value={item}
              onSave={(next) => set(replaced(list, i, next as LabeledLink))}
              onRemove={() => set(without(list, i), `${item.label} is removed from the menu.`)}
            >
              {item.label}
            </Editable>
          </div>
        )}
      </Sortable>
      {!disabled && (
        <Editable label="Add to the menu" className={addLook} fields={linkFields(links)} value={{ label: "", href: "" }} save="Add" onSave={(next) => set([...list, next as LabeledLink], `${next.label} is in the menu.`)}>
          <Icon name="plus" />
          Add
        </Editable>
      )}
    </div>
  );
}

/** Laid out like the footer itself, one column beside the other. Where there is no room for that, one column is open at a time. */
export function FooterMenu({ value, onChange, links, disabled }: Board<Menus>) {
  const columns = value.footer;
  const [open, setOpen] = useState(-1);
  const set = (footer: Menus["footer"], message?: string) => onChange({ footer }, message);
  return (
    <div className="grid grid-cols-1 gap-x-3 px-3 pt-1 pb-4 @md:grid-cols-2 @md:gap-y-5 @3xl:grid-cols-4">
      {columns.map((column, at) => {
        const put = (items: LabeledLink[], message?: string) => set(replaced(columns, at, { ...column, links: items }), message);
        return (
          <div key={at} className="min-w-0">
            <button
              type="button"
              aria-expanded={open === at}
              onClick={() => setOpen(open === at ? -1 : at)}
              className="squircle flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-2 text-left text-sm transition-colors hover:bg-black/4 @md:hidden"
            >
              <span className="font-semibold">{column.title}</span>
              <span className="ml-auto text-slate">{column.links.length === 1 ? "1 link" : `${column.links.length} links`}</span>
              <Icon name="down" className={`size-4 text-slate transition-transform duration-150 ${open === at ? "rotate-180" : ""}`} />
            </button>
            <div className={open === at ? "pb-3" : "@max-md:hidden"}>
              <Editable
                label={`${column.title}, column name. Change`}
                className="squircle group flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-2 text-left text-sm font-semibold transition-colors enabled:hover:bg-black/4 aria-expanded:bg-azure/8"
                disabled={disabled}
                fields={[{ key: "title", label: "Column name", required: true }]}
                value={{ title: column.title }}
                onSave={(next) => set(replaced(columns, at, { ...column, title: String(next.title) }))}
                remove="Remove column"
                onRemove={() => set(without(columns, at), `The ${column.title} column is removed.`)}
              >
                <span className="truncate @max-md:hidden">{column.title}</span>
                <span className="font-normal text-slate @md:hidden">Rename or remove this column</span>
                {!disabled && <Icon name="pencil" className="size-4 text-black/35 group-hover:text-black" />}
              </Editable>
              <Sortable
                items={column.links}
                keyOf={(item, i) => `${item.href}${i}`}
                disabled={disabled || column.links.length < 2}
                onMove={(from, to) => put(moved(column.links, from, to), `${column.links[from].label} moved.`)}
              >
                {(item, i, grip) => (
                  <div className="squircle flex items-center rounded-xl transition-colors hover:bg-black/4">
                    {grip}
                    <Editable
                      label={`${item.label}. Change`}
                      className="squircle min-h-10 min-w-0 flex-1 truncate rounded-xl px-2 text-left text-sm aria-expanded:bg-azure/8 aria-expanded:text-azure"
                      disabled={disabled}
                      fields={linkFields(links)}
                      value={item}
                      onSave={(next) => put(replaced(column.links, i, next as LabeledLink))}
                      onRemove={() => put(without(column.links, i), `${item.label} is removed from the footer.`)}
                    >
                      {item.label}
                    </Editable>
                  </div>
                )}
              </Sortable>
              {!disabled && (
                <Editable
                  label={`Add a link under ${column.title}`}
                  className={addLook}
                  fields={linkFields(links)}
                  value={{ label: "", href: "" }}
                  save="Add"
                  onSave={(next) => put([...column.links, next as LabeledLink], `${next.label} is in the footer.`)}
                >
                  <Icon name="plus" />
                  Add a link
                </Editable>
              )}
            </div>
          </div>
        );
      })}
      {!disabled && columns.length < 4 && (
        <div>
          <Editable
            label="Add a column"
            className={addLook}
            fields={[{ key: "title", label: "Column name", required: true }]}
            value={{ title: "" }}
            save="Add"
            onSave={(next) => set([...columns, { title: String(next.title), links: [] }])}
          >
            <Icon name="plus" />
            Add a column
          </Editable>
        </div>
      )}
    </div>
  );
}

/** The section above the footer: what it says, and the short links under it. */
export function StripText({ value, onChange, links, disabled }: Board<Contact>) {
  const list = value.stripLinks;
  const set = (stripLinks: Contact["stripLinks"], message?: string) => onChange({ stripLinks }, message);
  const fields: FormField[] = [
    { key: "title", label: "Title", required: true },
    { key: "text", label: "Text", kind: "lines" },
    { key: "href", label: "Opens", kind: "link", links, required: true },
  ];
  return (
    <>
      <Row
        label="Title"
        text={value.stripTitle}
        add="Add a title"
        disabled={disabled}
        fields={[{ key: "stripTitle", label: "Title", kind: "lines", required: true }]}
        value={{ stripTitle: value.stripTitle }}
        onSave={onChange}
      />
      <Row label="Text" text={value.stripText} add="Add a text" disabled={disabled} fields={[{ key: "stripText", label: "Text", kind: "lines" }]} value={{ stripText: value.stripText }} onSave={onChange} />
      <div className="border-t border-hairline px-3 py-3">
        <Sortable
          flow
          className="grid grid-cols-1 gap-2 @md:grid-cols-3"
          items={list}
          keyOf={(item, i) => `${item.href}${i}`}
          disabled={disabled || list.length < 2}
          onMove={(from, to) => set(moved(list, from, to), `${list[from].title} moved.`)}
        >
          {(item, i, grip) => (
            <div className="squircle flex h-full items-start rounded-xl border border-hairline pt-1 transition-colors hover:border-black/40">
              <span className="pt-1 pl-1">{grip}</span>
              <Editable
                label={`${item.title}. Change`}
                className="squircle min-w-0 flex-1 self-stretch rounded-xl py-2 pr-3 pl-1.5 text-left text-sm aria-expanded:text-azure"
                disabled={disabled}
                fields={fields}
                value={item}
                onSave={(next) => set(replaced(list, i, next as Contact["stripLinks"][number]))}
                onRemove={() => set(without(list, i), `${item.title} is removed.`)}
              >
                <span className="block font-medium">{item.title}</span>
                <span className="mt-0.5 line-clamp-2 text-slate">{item.text}</span>
              </Editable>
            </div>
          )}
        </Sortable>
        {!disabled && list.length < 3 && (
          <Editable label="Add a link" className={addLook} fields={fields} value={{ title: "", text: "", href: "" }} save="Add" onSave={(next) => set([...list, next as Contact["stripLinks"][number]])}>
            <Icon name="plus" />
            Add a link
          </Editable>
        )}
      </div>
    </>
  );
}

export function SubscribeText({ value, onChange, disabled }: Omit<Board<Contact>, "links">) {
  return (
    <>
      <Row
        label="Title"
        text={value.subscribeTitle}
        add="Add a title"
        disabled={disabled}
        fields={[{ key: "subscribeTitle", label: "Title", required: true }]}
        value={{ subscribeTitle: value.subscribeTitle }}
        onSave={onChange}
      />
      <Row
        label="Text"
        text={value.subscribeText}
        add="Add a text"
        disabled={disabled}
        fields={[{ key: "subscribeText", label: "Text", kind: "lines" }]}
        value={{ subscribeText: value.subscribeText }}
        onSave={onChange}
      />
    </>
  );
}

const idOf = (label: string) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "topic";

/** New topics go before "Something else", which stays last. Known topics keep their id, because links point to it. */
export function Topics({ value, onChange, disabled }: Omit<Board<Contact>, "links">) {
  const topics = value.topics;
  function set(labels: string[]) {
    const removed = topics.find((topic) => !labels.includes(topic.label));
    const added = labels.find((label) => !topics.some((topic) => topic.label === label));
    const next = topics.filter((topic) => topic !== removed);
    if (added) {
      const last = next.findIndex((topic) => topic.id === "other");
      let id = idOf(added);
      while (next.some((topic) => topic.id === id)) id += "-2";
      next.splice(last === -1 ? next.length : last, 0, { id, label: added });
    }
    onChange({ topics: next }, added ? `“${added}” is added.` : `“${removed?.label}” is removed.`);
  }
  return (
    <div className="px-4 pt-1 pb-4">
      <Tags label="topics" values={topics.map((topic) => topic.label)} disabled={disabled} onChange={set} />
    </div>
  );
}
