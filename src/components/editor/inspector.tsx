"use client";

import { useEffect, useRef, useState } from "react";
import { shapes, type Json } from "@/content/fit";
import { isDark, isLead, kinds, limits, tones, type Button, type Item, type Section } from "@/content/sections";
import { Fields } from "../admin/doc-editor";
import { Amount, Choices, field, Group, Icon, IconButton, LinkBox, Named, PhotoBox, Sortable, TextBox, Toggle, uiButton } from "./kit";
import { moved, newButton, newItem, setIn, shared, type Chosen, type Draft } from "./state";

export type Link = { href: string; name: string };
export type Tab = "content" | "design";
type Change = (change: Partial<Section>, tag?: string) => void;

const sizes = [
  { value: "s", name: "S" },
  { value: "m", name: "M" },
  { value: "l", name: "L" },
  { value: "xl", name: "XL" },
];

function Buttons({ section, chosen, links, change }: { section: Section; chosen: Chosen; links: Link[]; change: Change }) {
  const picked = /^buttons\.(\d+)/.exec(chosen?.at ?? "")?.[1];
  const set = (i: number, part: Partial<Button>) => change({ buttons: section.buttons.map((button, n) => (n === i ? { ...button, ...part } : button)) }, `buttons.${i}`);
  return (
    <Group title="Buttons" action={section.buttons.length < 6 && <IconButton icon="plus" label="Add a button" className="-my-1.5 -mr-1.5" onClick={() => change({ buttons: [...section.buttons, newButton()] })} />}>
      {section.buttons.length === 0 && <p className="text-slate">No buttons yet.</p>}
      <Sortable items={section.buttons} keyOf={(_, i) => String(i)} onMove={(from, to) => change({ buttons: moved(section.buttons, from, to) })}>
        {(button, i, grip) => (
          <Entry key={`${section.id}${i}`} title={button.label || "Button"} open={picked === String(i)} grip={grip} onRemove={() => change({ buttons: section.buttons.filter((_, n) => n !== i) })}>
            <TextBox label="Words" value={button.label} onChange={(label) => set(i, { label })} />
            <LinkBox value={button.href} links={[...links, { href: "calendar:", name: "The calendar pop-up" }]} onChange={(href) => set(i, { href })} />
            <Choices
              label="Style"
              value={button.look}
              options={[
                { value: "gold", name: "Solid" },
                { value: "line", name: "Outline" },
                { value: "text", name: "Link" },
              ]}
              onChange={(look) => set(i, { look: String(look) })}
            />
          </Entry>
        )}
      </Sortable>
    </Group>
  );
}

/** One row of a list that opens to show its settings. Picking it on the canvas opens it too. */
function Entry({ title, open: picked, grip, onRemove, onCopy, children }: { title: string; open: boolean; grip: React.ReactNode; onRemove: () => void; onCopy?: () => void; children: React.ReactNode }) {
  const [open, setOpen] = useState(picked);
  const [before, setBefore] = useState(picked);
  const box = useRef<HTMLDivElement>(null);
  if (picked !== before) {
    setBefore(picked);
    if (picked) setOpen(true);
  }
  useEffect(() => {
    if (picked) box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [picked]);
  return (
    <div ref={box} className={`squircle group/entry -mx-2 rounded-lg ${open ? "my-1 bg-azure/5" : "hover:bg-black/4"}`}>
      <div className="flex items-center gap-1 px-1">
        {grip}
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-8 min-w-0 flex-1 items-center gap-1.5 text-left">
          <Icon name="right" className={`size-3 text-slate transition-transform duration-150 ${open ? "rotate-90" : ""}`} />
          <span className="truncate">{title}</span>
        </button>
        <span className="flex opacity-0 group-focus-within/entry:opacity-100 group-hover/entry:opacity-100 pointer-coarse:opacity-100">
          {onCopy && <IconButton icon="copy" label={`Duplicate ${title}`} className="size-7" onClick={onCopy} />}
          <IconButton icon="trash" label={`Delete ${title}`} className="size-7" onClick={onRemove} />
        </span>
      </div>
      {open && <div className="grid gap-3 px-3 pt-1 pb-3">{children}</div>}
    </div>
  );
}

const iconNames: Record<string, string> = { "": "None", wheel: "Rotary wheel", handshake: "Handshake", people: "People", star: "Star" };

function Items({ section, chosen, links, change }: { section: Section; chosen: Chosen; links: Link[]; change: Change }) {
  const kind = kinds[section.type];
  const has = (part: NonNullable<typeof kind.item>[number]) => kind.item?.includes(part);
  const name = kind.itemName ?? "item";
  const picked = /^items\.(\d+)/.exec(chosen?.at ?? "")?.[1];
  const set = (i: number, part: Partial<Item>) => change({ items: section.items.map((item, n) => (n === i ? { ...item, ...part } : item)) }, `items.${i}.${Object.keys(part)[0]}`);
  return (
    <Group
      title={`${name[0].toUpperCase()}${name.slice(1)}s`}
      action={
        section.items.length < 60 && (
          <IconButton
            icon="plus"
            label={`Add a ${name}`}
            className="-my-1.5 -mr-1.5"
            onClick={() => change({ items: [...section.items, { ...newItem(), title: has("title") && name !== "photo" ? `New ${name}` : "", icon: has("icon") ? "star" : "" }] })}
          />
        )
      }
    >
      {section.items.length === 0 && <p className="text-slate">Nothing here yet.</p>}
      <Sortable items={section.items} keyOf={(_, i) => String(i)} onMove={(from, to) => change({ items: moved(section.items, from, to) })}>
        {(item, i, grip) => (
          <Entry
            key={`${section.id}${i}`}
            title={item.title || item.photo.alt || `${name[0].toUpperCase()}${name.slice(1)} ${i + 1}`}
            open={picked === String(i)}
            grip={grip}
            onRemove={() => change({ items: section.items.filter((_, n) => n !== i) })}
            onCopy={() => change({ items: section.items.toSpliced(i + 1, 0, structuredClone(item)) })}
          >
            {has("photo") && <PhotoBox value={item.photo} onChange={(photo) => set(i, { photo })} />}
            {has("title") && <TextBox label={section.type === "gallery" ? "Caption" : "Title"} value={item.title} onChange={(title) => set(i, { title })} />}
            {has("text") && <TextBox lines label="Text" value={item.text} onChange={(text) => set(i, { text })} />}
            {has("date") && (
              <Named label="Date">
                <input type="date" value={item.date} onChange={(event) => set(i, { date: event.target.value })} className={field} />
              </Named>
            )}
            {has("icon") && (
              <Named label="Icon">
                <select value={item.icon} onChange={(event) => set(i, { icon: event.target.value })} className={field}>
                  {Object.entries(iconNames).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Named>
            )}
            {has("link") && (
              <>
                <TextBox label="Link words" value={item.label} placeholder="No link" onChange={(label) => set(i, { label })} />
                {item.label && <LinkBox value={item.href} links={links} onChange={(href) => set(i, { href })} />}
              </>
            )}
          </Entry>
        )}
      </Sortable>
    </Group>
  );
}

/** Everything that can be changed about one section. Colors are limited to Rotary’s, and type keeps the site’s fonts. */
export function SectionPanel({ section, chosen, links, change, tab, onTab }: { section: Section; chosen: Chosen; links: Link[]; change: Change; tab: Tab; onTab: (tab: Tab) => void }) {
  const kind = kinds[section.type];
  const fields = kind.fields;
  const has = (control: (typeof kind.controls)[number]) => kind.controls.includes(control);
  const lead = isLead(section);
  // The card section draws its text on the right to begin with.
  const leftFlipped = section.flip !== (section.type === "card");
  const onPhoto = section.type === "hero" && section.photo.src !== "";
  const words = fields.some((name) => ["title", "text", "note"].includes(name));
  const noteName = { leadProject: "Summary", letter: "Name and role", quote: "Name", picture: "Caption" }[section.type] ?? "Small note";
  const photoGroup = fields.includes("photo") && (
    <Group title={section.type === "hero" ? "Background photo" : "Photo"}>
      <PhotoBox value={section.photo} describe={section.type !== "hero"} onChange={(photo) => change({ photo }, "photo")} />
    </Group>
  );

  return (
    <div key={section.id}>
      <div role="tablist" aria-label="What to change" className="squircle mx-4 mb-1 flex rounded-lg bg-field p-0.5">
        {(["content", "design"] as const).map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={tab === name}
            onClick={() => onTab(name)}
            className="squircle min-h-8 flex-1 rounded-md text-slate transition-colors hover:text-black aria-selected:bg-white aria-selected:font-medium aria-selected:text-black aria-selected:shadow-sm"
          >
            {name === "content" ? "Content" : "Design"}
          </button>
        ))}
      </div>
      {tab === "content" && (
        <>
          {kind.source && (
            <Group title="Where this comes from">
              <p className="text-slate">The list itself is kept in {kind.source.name}, so it stays the same on every page.</p>
              <a href={kind.source.href} target="_blank" rel="noreferrer" className={`${uiButton()} justify-self-start`}>
                Edit {kind.source.name.toLowerCase()}
              </a>
            </Group>
          )}
          {words && (
            <Group title="Words">
              {fields.includes("title") && <TextBox lines label="Heading" value={section.title} onChange={(title) => change({ title }, "title")} />}
              {lead && fields.includes("note") && <TextBox lines label={noteName} value={section.note} onChange={(note) => change({ note }, "note")} />}
              {fields.includes("text") && <TextBox lines label={section.type === "quote" ? "Quotation" : "Text"} value={section.text} onChange={(text) => change({ text }, "text")} />}
              {!lead && fields.includes("note") && <TextBox lines label={noteName} value={section.note} onChange={(note) => change({ note }, "note")} />}
            </Group>
          )}
          {(fields.includes("date") || fields.includes("category")) && (
            <Group title="Details">
              {fields.includes("category") && (
                <Named label={section.type === "leadProject" ? "Area of focus" : "Category"}>
                  <input list="categories" value={section.category} onChange={(event) => change({ category: event.target.value }, "category")} className={field} />
                  <datalist id="categories">
                    {(section.type === "leadProject"
                      ? [
                          "Peacebuilding and conflict prevention",
                          "Disease prevention and treatment",
                          "Water, sanitation, and hygiene",
                          "Maternal and child health",
                          "Basic education and literacy",
                          "Community economic development",
                          "Environment",
                        ]
                      : ["Announcement", "Service Story", "Fellowship", "Member News"]
                    ).map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                </Named>
              )}
              <Named label="Date">
                <input type="date" value={section.date} onChange={(event) => change({ date: event.target.value }, "date")} className={field} />
              </Named>
              {fields.includes("place") && <TextBox label="Place" value={section.place} onChange={(place) => change({ place }, "place")} />}
              {section.type === "leadProject" && <p className="text-slate">A project with a date also appears on the calendar.</p>}
            </Group>
          )}
          {photoGroup}
          {fields.includes("items") && <Items section={section} chosen={chosen} links={links} change={change} />}
          {fields.includes("buttons") && <Buttons section={section} chosen={chosen} links={links} change={change} />}
          {(fields.includes("count") || fields.includes("form") || fields.includes("detail") || fields.includes("card")) && (
            <Group title="What to show">
              {fields.includes("form") && (
                <Choices
                  label="Form"
                  value={section.form}
                  options={[
                    { value: "rsvp", name: "RSVP" },
                    { value: "volunteer", name: "Help" },
                    { value: "contact", name: "Contact" },
                  ]}
                  onChange={(form) => change({ form: String(form) })}
                />
              )}
              {fields.includes("count") && (
                <>
                  <Toggle label="Show all of them" value={section.count === 0} onChange={(all) => change({ count: all ? 0 : 3 })} />
                  {section.count > 0 && <Amount label="How many" value={section.count} range={[1, 24]} onChange={(count) => change({ count }, "count")} />}
                </>
              )}
              {fields.includes("filter") && <Toggle label="Let visitors filter by category" value={section.filter} onChange={(filter) => change({ filter })} />}
              {fields.includes("detail") && <Toggle label="Explain each step" value={section.detail} onChange={(detail) => change({ detail })} />}
              {fields.includes("card") && <Toggle label="Membership card beside the text" value={section.card} onChange={(card) => change({ card })} />}
            </Group>
          )}
        </>
      )}
      {tab === "design" && (
        <>
          <Group title="Layout">
            {has("align") && (
              <Choices
                label="Align"
                value={section.align}
                options={[
                  { value: "left", name: "Left", icon: "left" },
                  { value: "center", name: "Center", icon: "center" },
                ]}
                onChange={(align) => change({ align: String(align) })}
              />
            )}
            {has("head") && section.align !== "center" && (
              <Choices
                label="Heading"
                value={section.head}
                options={[
                  { value: "stack", name: "Above" },
                  { value: "side", name: "Beside" },
                ]}
                onChange={(head) => change({ head: String(head) })}
              />
            )}
            {has("width") && (
              <Choices
                label="Width"
                value={section.width}
                options={[
                  { value: "wide", name: "Full" },
                  { value: "medium", name: "Medium" },
                  { value: "narrow", name: "Narrow" },
                ]}
                onChange={(width) => change({ width: String(width) })}
              />
            )}
            {has("columns") && <Choices label="Columns" value={section.columns} options={[1, 2, 3, 4].map((n) => ({ value: n, name: String(n) }))} onChange={(columns) => change({ columns: Number(columns) })} />}
            {has("split") && (
              <Amount label="Left side" unit="percent" value={leftFlipped ? 100 - section.split : section.split} range={limits.split} onChange={(left) => change({ split: leftFlipped ? 100 - left : left }, "split")} />
            )}
            {has("flip") && (
              <button type="button" className={`${uiButton()} justify-self-start`} onClick={() => change({ flip: !section.flip })}>
                <Icon name="swap" /> Swap sides
              </button>
            )}
            {has("gap") && <Amount label="Gap" unit="pixels" value={section.gap} range={limits.gap} step={4} onChange={(gap) => change({ gap }, "gap")} />}
            {has("height") && (section.type !== "hero" || onPhoto) && (
              <Amount
                label={section.type === "hero" || section.type === "slideshow" ? "Height" : "Photo height"}
                unit="pixels"
                value={section.height}
                range={limits.height}
                step={10}
                onChange={(height) => change({ height }, "height")}
              />
            )}
            {has("space") && !onPhoto && (
              <>
                <Amount label="Space above" unit="pixels" value={section.top} range={limits.top} step={4} onChange={(top) => change({ top }, "top")} />
                <Amount label="Space below" unit="pixels" value={section.bottom} range={limits.bottom} step={4} onChange={(bottom) => change({ bottom }, "bottom")} />
              </>
            )}
          </Group>

          <Group title="Look">
            {has("tone") && !onPhoto && (
              <div className="grid gap-1.5">
                <div role="group" aria-label="Background" className="flex gap-1.5">
                  {tones
                    .filter((tone) => !kind.lightOnly || (!isDark(tone.key) && tone.key !== "gold"))
                    .map((tone) => (
                      <button
                        key={tone.key}
                        type="button"
                        title={tone.name}
                        aria-label={tone.name}
                        aria-pressed={section.tone === tone.key}
                        onClick={() => change({ tone: tone.key })}
                        className={`squircle size-8 rounded-lg border border-black/15 outline-offset-2 outline-azure transition-transform active:scale-95 aria-pressed:outline-2 ${tone.color}`}
                      />
                    ))}
                </div>
                <p className="text-slate">{tones.find((tone) => tone.key === section.tone)?.name} background. Text and buttons adjust to stay readable.</p>
              </div>
            )}
            {has("titleSize") && <Choices label={section.type === "quote" ? "Text size" : "Heading size"} value={section.titleSize} options={sizes} onChange={(titleSize) => change({ titleSize: String(titleSize) })} />}
            {has("textSize") && <Choices label="Text size" value={section.textSize} options={sizes.slice(0, 3)} onChange={(textSize) => change({ textSize: String(textSize) })} />}
            {has("shape") && (
              <Named row label="Photo shape">
                <select value={section.shape} onChange={(event) => change({ shape: event.target.value })} className={field}>
                  <option value="wide">Wide, 16 by 9</option>
                  <option value="photo">Photo, 4 by 3</option>
                  <option value="square">Square</option>
                  <option value="tall">Tall, 4 by 5</option>
                </select>
              </Named>
            )}
            {has("round") && <Amount label="Corners" unit="pixels" value={section.round} range={limits.round} onChange={(round) => change({ round }, "round")} />}
            {has("shade") && section.type !== "hero" && section.type !== "leadProject" && (
              <Amount label="Photo shade" unit="percent" value={section.shade} range={limits.shade} onChange={(shade) => change({ shade }, "shade")} />
            )}
            {has("shade") && (onPhoto || (section.type === "leadProject" && section.photo.src)) && (
              <Amount label="Photo shade" unit="percent" value={section.shade} range={limits.shade} onChange={(shade) => change({ shade }, "shade")} />
            )}
            {has("lines") && <Toggle label="Line above each column" value={section.lines} onChange={(lines) => change({ lines })} />}
          </Group>

          {!lead && (
            <Group title="Where it shows">
              {(["desktop", "tablet", "phone"] as const).map((name) => (
                <Toggle
                  key={name}
                  label={`On a ${name}`}
                  value={!section.hideOn.includes(name)}
                  onChange={(show) => change({ hideOn: show ? section.hideOn.filter((item) => item !== name) : [...section.hideOn, name] })}
                />
              ))}
              <TextBox
                label="Name for links, so a button can jump here"
                value={section.anchor}
                placeholder="For example: sponsors"
                onChange={(anchor) => change({ anchor: anchor.toLowerCase().replace(/[^a-z0-9-]+/g, "-") }, "anchor")}
              />
            </Group>
          )}
        </>
      )}
    </div>
  );
}

/** The menu, contact section and footer appear on every page, so they get their own panel. */
export function SharedPanel({ id, draft, onChange }: { id: string; draft: Draft; onChange: (change: Partial<Draft>, tag: string) => void }) {
  const menus = shapes.menus as Record<string, Json>;
  const contact = shapes.contact as Record<string, Json>;
  const pick = (names: string[]) => Object.fromEntries(names.map((name) => [name, contact[name]]));
  return (
    <div className="@container grid grid-cols-1 gap-4 border-t border-black/8 px-4 py-4">
      <p className="text-slate">This is the same on every page. Changes go live when you publish. The logo and its colors follow Rotary’s rules and can’t be changed.</p>
      <div className="grid gap-5">
        {id === "strip" ? (
          <Fields
            shape={pick(["stripTitle", "stripText", "stripLinks", "subscribeTitle", "subscribeText"])}
            value={draft.contact as unknown as Json}
            onChange={(contact) => onChange({ contact: contact as unknown as Draft["contact"] }, "contact")}
          />
        ) : (
          <Fields shape={id === "header" ? { main: menus.main } : { footer: menus.footer }} value={draft.menus as unknown as Json} onChange={(menus) => onChange({ menus: menus as unknown as Draft["menus"] }, "menus")} />
        )}
      </div>
      {id !== "strip" && (
        <a href="/admin/content/settings" target="_blank" rel="noreferrer" className={`${uiButton()} justify-self-start`}>
          Edit name, email and social links
        </a>
      )}
    </div>
  );
}

export const isShared = (id?: string) => shared.some((item) => item.id === id);
export { setIn };
