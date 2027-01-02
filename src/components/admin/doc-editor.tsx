"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import type { Content, DocKey } from "@/content/defaults";
import { asLink, type PageLink } from "@/content/links";
import { addDays, isRegularMeeting, longDate, months, scheduleText, weekdays } from "@/lib/dates";
import { Icon, Sortable } from "../editor/kit";
import { moved } from "../editor/state";
import { buttonClass } from "../ui";
import { addLook, FooterMenu, MainMenu, StripText, SubscribeText, Topics } from "./boards";
import { Block, Editable, EditForm, Row, type FormField, type Values } from "./edit";
import { PageHead, Saving, type Tab } from "./head";
import { Pick, Switch, TimePick, type Option } from "./pick";
import { SidePanel } from "./side-panel";
import { useDoc } from "./use-doc";

type Save<K extends DocKey> = (change: Partial<Content[K]>, message?: string) => void;
type Screen<K extends DocKey> = { value: Content[K]; save: Save<K>; disabled: boolean };

const cities: Record<string, string[]> = {
  Batangas: ["Lipa City", "Batangas City", "Calaca City", "Santo Tomas City", "Tanauan City"],
  Laguna: ["Biñan City", "Cabuyao City", "Calamba City", "San Pablo City", "San Pedro City", "Santa Rosa City"],
  Quezon: ["Lucena City", "Tayabas City"],
  "Oriental Mindoro": ["Calapan City"],
  Marinduque: ["Boac"],
  "Camarines Norte": ["Daet"],
  "Camarines Sur": ["Iriga City", "Naga City"],
  Albay: ["Legazpi City", "Ligao City", "Tabaco City"],
  Sorsogon: ["Sorsogon City"],
  Catanduanes: ["Virac"],
  Masbate: ["Masbate City"],
};
const cityList: Option[] = Object.entries(cities).flatMap(([province, names]) => names.map((name) => ({ value: name, label: name, note: province })));
const provinceOf = (city: string) => Object.keys(cities).find((province) => cities[province].includes(city));
const plain = (list: string[]): Option[] => list.map((item) => ({ value: item, label: item }));

const networks = [
  { key: "Facebook", home: "facebook.com" },
  { key: "Instagram", home: "instagram.com" },
  { key: "LinkedIn", home: "linkedin.com/company" },
  { key: "YouTube", home: "youtube.com" },
] as const;

/** Accepts a full address, one without https://, or just the page's name. */
function profile(home: string, text: string) {
  const typed = text.trim();
  const site = home.split("/")[0];
  if (/^@?[\w.-]+$/.test(typed) && !typed.includes(site)) return `https://www.${home}/${site === "youtube.com" ? `@${typed.replace(/^@/, "")}` : typed.replace(/^@/, "")}`;
  const link = asLink(typed).replace(/^http:/, "https:");
  return new RegExp(`^https://([\\w-]+\\.)?${site.replace(".", "\\.")}/.`).test(link) ? link : "";
}

const choice =
  "squircle min-h-10 min-w-0 flex-1 rounded-lg text-sm text-slate transition enabled:hover:text-black enabled:active:scale-95 aria-pressed:bg-azure aria-pressed:font-medium aria-pressed:text-white aria-pressed:hover:text-white disabled:opacity-60";

function MeetingTimes({ value, save, disabled, today }: Screen<"settings"> & { today: string }) {
  const meeting = value.meeting;
  const weeks = (meeting.weeks.match(/[1-5]/g) ?? []).map(Number);
  const set = (part: Partial<typeof meeting>) => save({ meeting: { ...meeting, ...part } }, `Meetings: ${scheduleText({ ...meeting, ...part })}.`);
  const next = meeting.weekday
    ? Array.from({ length: 70 }, (_, i) => addDays(today, i))
        .filter((day) => isRegularMeeting(day, meeting))
        .slice(0, 2)
    : [];
  return (
    <>
      <div className="grid gap-2 px-5 pb-4">
        <div role="group" aria-label="Weeks of the month" className="squircle flex gap-0.5 rounded-xl bg-field p-1">
          {["1st", "2nd", "3rd", "4th", "5th"].map((name, i) => {
            const on = weeks.includes(i + 1);
            return (
              <button
                key={name}
                type="button"
                aria-pressed={on}
                disabled={disabled || (on && weeks.length === 1)}
                title={on && weeks.length === 1 ? "Keep at least one week" : undefined}
                onClick={() => set({ weeks: (on ? weeks.filter((week) => week !== i + 1) : [...weeks, i + 1]).sort().join(", ") })}
                className={choice}
              >
                {name}
              </button>
            );
          })}
        </div>
        <div role="group" aria-label="Day of the week" className="squircle flex gap-0.5 rounded-xl bg-field p-1">
          {weekdays.map((day) => (
            <button key={day} type="button" aria-pressed={meeting.weekday === day} aria-label={day} disabled={disabled} onClick={() => meeting.weekday !== day && set({ weekday: day })} className={choice}>
              {day.slice(0, 3)}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm text-slate">
          <TimePick
            label="Starts"
            value={meeting.start}
            disabled={disabled}
            onChange={(start) => set({ start, end: meeting.end > start ? meeting.end : start < "22:00" ? `${String(Number(start.slice(0, 2)) + 2).padStart(2, "0")}${start.slice(2)}` : "23:30" })}
          />
          to
          <TimePick label="Ends" value={meeting.end} after={meeting.start} disabled={disabled} onChange={(end) => set({ end })} />
        </div>
        <p aria-live="polite" className="pt-1 text-sm">
          {meeting.weekday ? (
            <>
              <span className="font-medium">{scheduleText(meeting)}.</span>
              {next.length > 0 && <span className="text-slate"> Next: {next.map((day) => longDate(day).split(",")[0]).join(", then ")}.</span>}
            </>
          ) : (
            <span className="text-slate">{disabled ? "The day isn’t set yet." : "Choose the day, and every meeting appears on the calendar."}</span>
          )}
        </p>
      </div>
      <Row
        label="Venue"
        text={[meeting.venue, meeting.address].filter(Boolean).join(", ")}
        add="Add the venue"
        disabled={disabled}
        fields={[
          { key: "venue", label: "Name of the place", placeholder: "For example, Garachico" },
          { key: "address", label: "Street address", placeholder: "Street, barangay, city", hint: "Guests use this to find you." },
        ]}
        value={{ venue: meeting.venue, address: meeting.address }}
        onSave={(part) => save({ meeting: { ...meeting, ...part } }, "The venue is saved.")}
      />
      <Row
        label="For guests"
        text={meeting.guests}
        add="Add a note for guests"
        disabled={disabled}
        fields={[{ key: "guests", label: "A note for guests", kind: "lines" }]}
        value={{ guests: meeting.guests }}
        onSave={(part) => save({ meeting: { ...meeting, ...part } })}
      />
    </>
  );
}

function ClubScreen({ value, save, disabled, today }: Screen<"settings"> & { today: string }) {
  const row = (key: "name" | "description" | "email" | "footerText", label: string, add: string, field: Omit<FormField, "key" | "label">) => (
    <Row label={label} text={value[key]} add={add} disabled={disabled} fields={[{ key, label, ...field }]} value={{ [key]: value[key] }} onSave={save} />
  );
  const linked = networks.filter((item) => value.socials[item.key]);
  const social = ({ key, home }: (typeof networks)[number]) => ({
    fields: [
      {
        key: "link",
        label: `The club’s ${key} page`,
        placeholder: `${home}/yourclub`,
        hint: "Paste the link, or type just the page’s name.",
        fix: (text: string) => profile(home, text),
        wrong: `This isn’t a ${key} page. Open the page, copy its address, and paste it here.`,
      },
    ],
    value: { link: value.socials[key] },
    onSave: ({ link }: Values) => save({ socials: { ...value.socials, [key]: String(link).trim() } }, link ? `${key} is linked.` : `${key} is removed.`),
  });
  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
      <div className="grid grid-cols-1 gap-4">
        <Block title="About the club" sum={[value.name, value.city].filter(Boolean).join(", ")}>
          {row("name", "Name", "Add the club’s name", { required: true })}
          <Row
            label="City"
            text={[value.city, value.province].filter(Boolean).join(", ")}
            add="Add the city"
            disabled={disabled}
            fields={[
              { key: "city", label: "City", kind: "pick", options: cityList, free: true, required: true, also: (city) => (provinceOf(city) ? { province: provinceOf(city) } : {}) },
              { key: "province", label: "Province", kind: "pick", options: plain(Object.keys(cities)), free: true, hint: "Filled in for you when you choose a city." },
            ]}
            value={{ city: value.city, province: value.province }}
            onSave={save}
          />
          {row("email", "Email", "Add the club’s email", { kind: "email", required: true, hint: "Messages from the website’s forms go here." })}
          {row("description", "Description", "Describe the club", { kind: "lines", required: true, hint: "Shown on the homepage and in search results." })}
          {row("footerText", "Footer line", "Add a line for the footer", { kind: "lines" })}
        </Block>
        <Block title="Who can find the site" sum={value.allowSearchEngines ? "Anyone, by searching" : "Only people with the link"}>
          <div className="border-t border-hairline">
            <Switch
              label="List the site on Google"
              text={value.allowSearchEngines ? "People can find it by searching." : "Only people with the link can find it."}
              value={value.allowSearchEngines}
              disabled={disabled}
              onChange={(allowSearchEngines) => save({ allowSearchEngines }, allowSearchEngines ? "Search engines may list the site." : "The site is hidden from search engines.")}
            />
          </div>
          <div className="border-t border-hairline">
            <Switch
              label="Say the site is a preview"
              text="A small note at the bottom of every page."
              value={value.showPreviewNote}
              disabled={disabled}
              onChange={(showPreviewNote) => save({ showPreviewNote }, showPreviewNote ? "The preview note is showing." : "The preview note is hidden.")}
            />
          </div>
        </Block>
      </div>
      <div className="grid grid-cols-1 gap-4">
        <Block id="meeting" title="Regular meeting" sum={value.meeting.weekday ? scheduleText(value.meeting) : "The day isn’t set yet"}>
          <MeetingTimes value={value} save={save} disabled={disabled} today={today} />
        </Block>
        <Block id="socials" title="Social media" sum={linked.map((item) => item.key).join(", ") || "None linked yet"}>
          {linked.map((item) => (
            <Row
              key={item.key}
              label={item.key}
              text={value.socials[item.key].replace(/^https:\/\/(www\.)?/, "")}
              add=""
              disabled={disabled}
              {...social(item)}
              onRemove={() => save({ socials: { ...value.socials, [item.key]: "" } }, `${item.key} is removed.`)}
            />
          ))}
          {disabled && linked.length === 0 && <p className="px-5 pb-4 text-sm text-slate">None linked yet.</p>}
          {linked.length < networks.length && !disabled && (
            <div className="flex flex-wrap items-center gap-1 border-t border-hairline px-2.5 py-2">
              {networks
                .filter((item) => !linked.includes(item))
                .map((item) => (
                  <Editable key={item.key} label={`Add ${item.key}`} className={addLook} {...social(item)} save="Add">
                    <Icon name="plus" />
                    {item.key}
                  </Editable>
                ))}
            </div>
          )}
        </Block>
      </div>
    </div>
  );
}

function FocusScreen({ value, save, disabled, today }: Screen<"events"> & { today: string }) {
  const list = value.monthlyFocus;
  const known = [...new Set(list.map((item) => item.focus).filter(Boolean))].sort();
  return (
    <Block start title="Rotary’s focus each month">
      <div className="grid grid-cols-1 gap-x-4 gap-y-2 px-5 pt-1 pb-5 sm:grid-cols-2 sm:gap-y-4 lg:grid-cols-3">
        {list.map((item, i) => {
          const current = months[Number(today.slice(5, 7)) - 1] === item.month;
          return (
            <div key={item.month} className="min-w-0 text-sm max-sm:grid max-sm:grid-cols-[5.5rem_minmax(0,1fr)] max-sm:items-center">
              <p className={`sm:mb-1.5 ${current ? "font-semibold" : "text-slate"}`}>
                {item.month}
                {current && <span className="max-sm:hidden">, this month</span>}
              </p>
              <Pick
                label={item.month}
                value={item.focus}
                options={plain(known)}
                search
                make={(text) => text}
                disabled={disabled}
                onChange={(focus) => save({ monthlyFocus: list.map((old, n) => (n === i ? { ...old, focus } : old)) }, `${item.month}: ${focus}.`)}
              />
            </div>
          );
        })}
      </div>
    </Block>
  );
}

const roles = [
  "President",
  "President-Elect",
  "President-Nominee",
  "Immediate Past President",
  "Vice President",
  "Secretary",
  "Treasurer",
  "Auditor",
  "Sergeant-at-Arms",
  "Club Administration Chair",
  "Membership Chair",
  "Public Image Chair",
  "Rotary Foundation Chair",
  "Service Projects Chair",
  "Youth Service Chair",
  "Club Learning Facilitator",
];

/** Which tile is open. The button that adds one sits at the top of the screen, so this is shared. */
function useTiles() {
  const [panel, setPanel] = useState({ open: false, at: -1, round: 0 });
  return { panel, show: (at: number) => setPanel((old) => ({ open: true, at, round: old.round + 1 })), close: () => setPanel((old) => ({ ...old, open: false })) };
}
type Tiles = ReturnType<typeof useTiles>;

const quiet = "squircle grid min-h-10 place-items-center rounded-xl px-2.5 font-medium text-azure transition-colors hover:bg-azure/8";

type PeopleListProps<T> = {
  tiles: Tiles;
  list: T[];
  onChange: (list: T[], message: string) => void;
  disabled: boolean;
  fields: FormField[];
  blank: T;
  /** "officer" or "partner". */
  noun: string;
  nameOf: (item: T) => string;
  empty: string;
  draw: (item: T) => ReactNode;
};

/** Tiles to drag into order. One opens in a side panel, which is also where a new one is filled in. */
function TileList<T extends Values>({ list, onChange, disabled, fields, blank, noun, nameOf, empty, draw, tiles }: PeopleListProps<T>) {
  const { panel, show, close } = tiles;
  const item = list[panel.at];
  return (
    <section aria-label={`${noun}s`}>
      {list.length === 0 && (
        <div className="squircle rounded-2xl border border-dashed border-black/25 px-5 py-10 text-center">
          <p className="mx-auto max-w-sm text-slate">{empty}</p>
        </div>
      )}
      <Sortable
        flow
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
        items={list}
        keyOf={(_, i) => String(i)}
        disabled={disabled || list.length < 2}
        onMove={(from, to) => onChange(moved(list, from, to), `${nameOf(list[from])} moved.`)}
      >
        {(entry, i, grip) => (
          <div className="squircle flex h-full items-center rounded-2xl bg-white pl-1.5 shadow-sm shadow-navy/5 transition-shadow hover:shadow-md">
            {grip}
            <button
              type="button"
              aria-label={`${nameOf(entry)}. ${disabled ? "Details" : "Change"}`}
              disabled={disabled}
              onClick={() => show(i)}
              className="squircle flex min-h-22 min-w-0 flex-1 items-center gap-3.5 self-stretch rounded-2xl py-3 pr-4 pl-1.5 text-left"
            >
              {draw(entry)}
            </button>
          </div>
        )}
      </Sortable>
      <SidePanel guard open={panel.open} onClose={close} title={item ? nameOf(item) : `New ${noun}`}>
        <EditForm
          key={panel.round}
          tall
          fields={fields}
          value={item ?? blank}
          save={item ? "Save" : `Add this ${noun}`}
          onClose={close}
          onSave={(next) => onChange(item ? list.map((old, i) => (i === panel.at ? (next as T) : old)) : [...list, next as T], `${nameOf(next as T)} is ${item ? "saved" : "added"}.`)}
          onRemove={
            item
              ? () =>
                  onChange(
                    list.filter((_, i) => i !== panel.at),
                    `${nameOf(item)} is removed.`,
                  )
              : undefined
          }
        />
      </SidePanel>
    </section>
  );
}

type Officer = Content["officers"]["list"][number];
const OfficersScreen = ({ value, save, disabled, tiles }: Screen<"officers"> & { tiles: Tiles }) => (
  <TileList<Officer>
    tiles={tiles}
    list={value.list}
    onChange={(list, message) => save({ list }, message)}
    disabled={disabled}
    noun="officer"
    blank={{ role: "", name: "", helps: "", photo: { src: "", alt: "", focus: 50 } }}
    nameOf={(item) => item.name || item.role}
    empty="Nobody is listed yet. Add the president first."
    fields={[
      { key: "role", label: "Role", kind: "pick", options: plain(roles), free: true, required: true, placeholder: "Choose a role" },
      { key: "name", label: "Name", placeholder: "First and last name", hint: "Until a name is here, the website says it will be announced." },
      { key: "helps", label: "Ask them about", kind: "lines", placeholder: "For example, dues and project budgets" },
      { key: "photo", label: "Photo", kind: "photo" },
    ]}
    draw={(item) => (
      <>
        <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-field text-slate">
          {item.photo.src ? <Image src={item.photo.src} alt="" fill sizes="56px" style={{ objectPosition: `50% ${item.photo.focus}%` }} className="object-cover" /> : <Icon name="club" className="size-6" />}
        </span>
        <span className="min-w-0 text-sm">
          <span className={`block truncate text-base font-medium ${item.name || disabled ? "" : "text-azure"}`}>{item.name || (disabled ? "Not named yet" : "Add a name")}</span>
          <span className="block truncate">{item.role}</span>
          <span className="block truncate text-slate">{item.helps}</span>
        </span>
      </>
    )}
  />
);

type Partner = Content["partners"]["list"][number];
const PartnersScreen = ({ value, save, disabled, links, tiles }: Screen<"partners"> & { links: PageLink[]; tiles: Tiles }) => (
  <TileList<Partner>
    tiles={tiles}
    list={value.list}
    onChange={(list, message) => save({ list }, message)}
    disabled={disabled}
    noun="partner"
    blank={{ name: "", text: "", href: "" }}
    nameOf={(item) => item.name}
    empty="No partners yet. Add the barangays, schools and businesses you serve with."
    fields={[
      { key: "name", label: "Name of the group", required: true, placeholder: "For example, Barangay Tambo" },
      { key: "text", label: "What you do together", kind: "lines" },
      { key: "href", label: "Their website, if they have one", kind: "link", links },
    ]}
    draw={(item) => (
      <span className="min-w-0 text-sm">
        <span className="block truncate text-base font-medium">{item.name}</span>
        <span className="line-clamp-2 text-slate">{item.text || "No description yet"}</span>
      </span>
    )}
  />
);

type Props<K extends DocKey> = {
  doc: K;
  value: Content[K];
  version: number;
  canEdit: boolean;
  history: { id: string; label: string; value: Content[K] }[];
  links: PageLink[];
  today: string;
  title: string;
  tabs: Tab[];
  /** Where it shows on the website. */
  path: string;
};

export function DocEditor<K extends DocKey>({ doc, value: saved, version, canEdit, history, links, today, title, tabs, path }: Props<K>) {
  const { value, save, busy } = useDoc(doc, saved, version);
  const [past, setPast] = useState(false);
  const tiles = useTiles();
  const disabled = !canEdit;
  const of = <T extends DocKey>() => ({ value: value as unknown as Content[T], save: save as unknown as Save<T>, disabled });
  const menus = of<"menus">();
  const contact = of<"contact">();

  return (
    <>
      <PageHead
        title={title}
        tabs={tabs}
        action={
          canEdit &&
          (doc === "officers" || doc === "partners") && (
            <button type="button" onClick={() => tiles.show(-1)} className={buttonClass()}>
              {doc === "officers" ? "Add an officer" : "Add a partner"}
            </button>
          )
        }
      >
        {canEdit ? (
          <Saving kind="live" busy={busy}>
            <span className="-my-2.5 flex">
              <a href={path} target="_blank" rel="noreferrer" className={quiet}>
                See it on the website
              </a>
              <button type="button" onClick={() => setPast(true)} className={quiet}>
                Earlier versions
              </button>
            </span>
          </Saving>
        ) : (
          <p className="text-sm text-slate">You can read this but not change it.</p>
        )}
      </PageHead>

      {doc === "settings" && <ClubScreen {...of<"settings">()} today={today} />}
      {doc === "officers" && <OfficersScreen {...of<"officers">()} tiles={tiles} />}
      {doc === "partners" && <PartnersScreen {...of<"partners">()} links={links} tiles={tiles} />}
      {doc === "events" && <FocusScreen {...of<"events">()} today={today} />}
      {doc === "menus" && (
        <div className="@container grid grid-cols-1 gap-4">
          <Block start title="Main menu" note={!disabled && "Drag to change the order, click to change a link"}>
            <MainMenu value={menus.value} onChange={menus.save} links={links} disabled={disabled} />
          </Block>
          <Block start title="Footer" note="Laid out as visitors see it">
            <FooterMenu value={menus.value} onChange={menus.save} links={links} disabled={disabled} />
          </Block>
        </div>
      )}
      {doc === "contact" && (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Block start title="Above the footer, on every page" className="@container">
            <StripText value={contact.value} onChange={contact.save} links={links} disabled={disabled} />
          </Block>
          <div className="grid grid-cols-1 gap-4">
            <Block title="Email updates" sum={contact.value.subscribeTitle}>
              <SubscribeText value={contact.value} onChange={contact.save} disabled={disabled} />
            </Block>
            <Block title="Topics in the contact form" sum={`${contact.value.topics.length} topics`}>
              <Topics value={contact.value} onChange={contact.save} disabled={disabled} />
            </Block>
          </div>
        </div>
      )}

      <SidePanel open={past} onClose={() => setPast(false)} title="Earlier versions" text="Choosing one puts it back on the website. You can undo it right after.">
        <ul className="overflow-y-auto px-3 pb-6">
          {history.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  setPast(false);
                  save(item.value, `Back to ${item.label}.`);
                }}
                className="squircle min-h-12 w-full rounded-xl px-3 text-left text-sm transition-colors hover:bg-black/4"
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </SidePanel>
    </>
  );
}
