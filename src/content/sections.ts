/**
 * Every page is a list of sections. The editor changes them, `fitPage` checks them, and
 * components/sections.tsx draws them, both on the website and on the editor's canvas.
 * Colors, fonts and the logo are not part of a section, so the Rotary branding can't be changed here.
 */
import { defaults, type Content, type Photo } from "./defaults";
import { cleanText } from "./fit";

export type Picture = Photo & { x?: number };
export type Button = { label: string; href: string; look: string };
export type Item = { title: string; text: string; label: string; href: string; date: string; icon: string; photo: Picture };

const noPhoto: Picture = { src: "", alt: "", focus: 50, x: 50 };
export const blankButton: Button = { label: "", href: "", look: "gold" };
export const blankItem: Item = { title: "", text: "", label: "", href: "", date: "", icon: "", photo: noPhoto };

export const tones = [
  { key: "page", name: "Light gray", color: "bg-page" },
  { key: "white", name: "White", color: "bg-white" },
  { key: "stage", name: "Blue gray", color: "bg-stage" },
  { key: "gold", name: "Rotary gold", color: "bg-gold" },
  { key: "royal", name: "Royal blue", color: "bg-royal" },
  { key: "navy", name: "Navy", color: "bg-navy" },
] as const;
export const isDark = (tone: string) => tone === "royal" || tone === "navy";

export const choices = {
  tone: tones.map((tone) => tone.key) as string[],
  width: ["wide", "medium", "narrow"],
  align: ["left", "center"],
  head: ["stack", "side"],
  titleSize: ["s", "m", "l", "xl"],
  textSize: ["s", "m", "l"],
  shape: ["natural", "wide", "photo", "square", "tall"],
  form: ["rsvp", "volunteer", "contact"],
  look: ["gold", "line", "text"],
  icon: ["", "wheel", "handshake", "people", "star"],
};

/** Lowest and highest value for each number, in the same units as the site's 1440-wide design. */
export const limits: Record<string, [number, number]> = { top: [0, 240], bottom: [0, 240], split: [30, 70], columns: [1, 4], gap: [8, 96], height: [240, 900], round: [0, 40], shade: [60, 100], count: [0, 24] };

const blank = {
  id: "",
  type: "text",
  hidden: false,
  anchor: "",
  tone: "page",
  top: 108,
  bottom: 108,
  width: "wide",
  align: "left",
  head: "stack",
  titleSize: "m",
  textSize: "m",
  split: 48,
  flip: false,
  columns: 3,
  gap: 32,
  lines: true,
  hideOn: [] as string[],
  title: "",
  text: "",
  note: "",
  buttons: [] as Button[],
  items: [] as Item[],
  photo: noPhoto,
  shape: "natural",
  height: 560,
  round: 0,
  shade: 100,
  count: 3,
  filter: false,
  detail: true,
  card: false,
  form: "rsvp",
  /* Only for the opening of a story or a project. */
  date: "",
  category: "",
  place: "",
};

export type Section = typeof blank;
export type Page = { title: string; description: string; sections: Section[] };
export type PageKind = "page" | "story" | "project";

export type Field = "title" | "text" | "note" | "buttons" | "items" | "photo" | "form" | "count" | "filter" | "detail" | "card" | "date" | "category" | "place";
export type Control = "tone" | "space" | "width" | "align" | "head" | "titleSize" | "textSize" | "split" | "flip" | "columns" | "gap" | "lines" | "shape" | "height" | "round" | "shade";

type Kind = {
  name: string;
  about: string;
  group: "Openings" | "Words" | "Photos" | "Lists" | "From the club" | "";
  fields: Field[];
  controls: Control[];
  /** What each list entry holds. */
  item?: ("title" | "text" | "link" | "icon" | "photo" | "date")[];
  itemName?: string;
  /** Too detailed to read on a dark or gold background. */
  lightOnly?: boolean;
  /** Where its list is managed, when that isn't the section itself. */
  source?: { name: string; href: string };
  start?: Partial<Section>;
};

const sample = (title: string, text: string, more: Partial<Item> = {}): Item => ({ ...blankItem, title, text, ...more });
const visit: Button = { label: "Visit a meeting", href: "/events#visit", look: "gold" };
const photo = (src: string, alt: string, focus: number): Picture => ({ src: `/photos/${src}.jpg`, alt, focus, x: 50 });
const cleanUp = photo("clean-up", "A club member lifting a bag of collected waste into a truck during a clean-up", 50);
const handshake = photo("handshake", "Two Rotary members shaking hands at a gathering", 35);
const food = photo("food-service", "Club members preparing cups of food outdoors", 55);
const common: Control[] = ["tone", "space", "width"];

export const kinds: Record<string, Kind> = {
  hero: {
    name: "Page opening",
    about: "A large title, with or without a photo behind it",
    group: "Openings",
    fields: ["title", "text", "buttons", "photo"],
    controls: ["tone", "space", "height", "shade", "align", "titleSize"],
    start: { title: "A clear title for this page", text: "One or two sentences about what people will find here.", buttons: [visit], photo: cleanUp, top: 112, bottom: 64, height: 600 },
  },
  slideshow: {
    name: "Photo slideshow",
    about: "A full-width opening with photos to switch between",
    group: "Openings",
    fields: ["title", "text", "items"],
    controls: ["height", "shade", "titleSize"],
    item: ["title", "text", "date", "photo"],
    itemName: "photo",
    start: {
      title: "Your headline\ngoes here.",
      text: "A sentence about the club.",
      titleSize: "xl",
      height: 720,
      items: [sample("First photo", "What is happening here.", { photo: food }), sample("Second photo", "What is happening here.", { photo: handshake })],
    },
  },
  banner: {
    name: "Invitation",
    about: "A short message and a button",
    group: "Words",
    fields: ["title", "text", "buttons"],
    controls: [...common, "align", "titleSize", "textSize"],
    start: {
      title: "Come and serve with us",
      text: "Join our next activity or visit a meeting. First-time guests are welcome.",
      align: "center",
      tone: "royal",
      titleSize: "l",
      buttons: [visit, { label: "Contact the club", href: "/contact", look: "line" }],
    },
  },
  text: {
    name: "Text",
    about: "Paragraphs in one readable column",
    group: "Words",
    fields: ["title", "text", "buttons", "card"],
    controls: [...common, "align", "titleSize", "textSize"],
    start: { title: "A heading", text: "Write your first paragraph here.\n\nLeave a blank line to start another one.", textSize: "l" },
  },
  story: {
    name: "Heading and story",
    about: "A heading on one side and paragraphs on the other",
    group: "Words",
    fields: ["title", "text", "buttons"],
    controls: [...common, "split", "flip", "titleSize", "textSize"],
    start: { title: "What this is about", text: "Tell the story here.\n\nLeave a blank line to start a new paragraph.", textSize: "l" },
  },
  quote: {
    name: "Quotation",
    about: "Words from a member or a partner",
    group: "Words",
    fields: ["text", "note", "photo"],
    controls: [...common, "align", "titleSize"],
    start: { text: "Write what the person said here.", note: "Name, and their role", tone: "white", titleSize: "m" },
  },
  letter: {
    name: "Letter",
    about: "A signed message with a portrait",
    group: "Words",
    fields: ["text", "note", "photo", "buttons"],
    controls: [...common, "split", "flip", "round", "textSize"],
    start: { text: "Write the message here.", note: "Name\nRole", photo: handshake, split: 38, textSize: "l" },
  },
  media: {
    name: "Photo and text",
    about: "A photo beside a heading, text and buttons",
    group: "Photos",
    fields: ["title", "text", "buttons", "photo"],
    controls: [...common, "split", "flip", "height", "round", "titleSize", "textSize"],
    start: { title: "Show what you are talking about", text: "Describe the photo’s story in a few sentences.", photo: food, split: 42, height: 520 },
  },
  gallery: {
    name: "Photo gallery",
    about: "A grid of photos with optional captions",
    group: "Photos",
    fields: ["title", "text", "items"],
    controls: [...common, "columns", "gap", "shape", "round", "align", "titleSize"],
    item: ["title", "photo"],
    itemName: "photo",
    start: { title: "Photos from the day", shape: "photo", gap: 16, items: [sample("", "", { photo: cleanUp }), sample("", "", { photo: handshake }), sample("", "", { photo: food })] },
  },
  picture: {
    name: "Large photo",
    about: "One photo, with a caption if you want it",
    group: "Photos",
    fields: ["photo", "note"],
    controls: [...common, "height", "round"],
    start: { photo: cleanUp, note: "", height: 620, top: 48, bottom: 48 },
  },
  columns: {
    name: "Columns",
    about: "Short points side by side",
    group: "Lists",
    fields: ["title", "text", "items"],
    controls: [...common, "columns", "gap", "lines", "head", "align", "titleSize"],
    item: ["title", "text", "link"],
    itemName: "column",
    start: { title: "Three things to know", items: [sample("First point", "Explain it in one sentence."), sample("Second point", "Explain it in one sentence."), sample("Third point", "Explain it in one sentence.")] },
  },
  icons: {
    name: "Points with icons",
    about: "Short points, each with a small icon",
    group: "Lists",
    fields: ["title", "items", "note"],
    controls: [...common, "columns", "gap", "titleSize"],
    item: ["title", "text", "icon"],
    itemName: "point",
    start: {
      columns: 4,
      top: 64,
      bottom: 64,
      items: ["wheel", "handshake", "people", "star"].map((icon, i) => sample(["Service", "Partnership", "Fellowship", "Leadership"][i], "Explain it in one sentence.", { icon })),
    },
  },
  rows: {
    name: "Wide list",
    about: "Rows with a name, a description and a link",
    group: "Lists",
    fields: ["title", "text", "buttons", "items"],
    controls: [...common, "head", "titleSize"],
    item: ["title", "text", "link"],
    itemName: "row",
    start: { title: "What we do", items: [sample("First item", "Describe it here.", { label: "Read more", href: "/service" }), sample("Second item", "Describe it here."), sample("Third item", "Describe it here.")] },
  },
  details: {
    name: "Heading and list",
    about: "A heading and button beside a list",
    group: "Lists",
    fields: ["title", "text", "buttons", "items"],
    controls: [...common, "split", "flip", "titleSize"],
    item: ["title", "text"],
    itemName: "row",
    start: { title: "What to bring", text: "A short introduction.", tone: "navy", items: [sample("First", "Describe it here."), sample("Second", "Describe it here."), sample("Third", "Describe it here.")] },
  },
  steps: {
    name: "Steps",
    about: "A path of steps in order",
    group: "Lists",
    fields: ["title", "text", "note", "buttons", "items", "detail"],
    controls: [...common, "split", "flip", "titleSize"],
    item: ["title", "text"],
    itemName: "step",
    start: { title: "How it works", text: "A short introduction.", items: [sample("First step", "What happens first."), sample("Second step", "What happens next."), sample("Last step", "How it ends.")] },
  },
  meeting: {
    name: "Meeting details",
    about: "Schedule, venue and guests, from Club details",
    group: "From the club",
    fields: ["title", "text", "buttons"],
    controls: [...common, "split", "flip", "titleSize"],
    source: { name: "Club details", href: "/admin/content/settings" },
    start: {
      title: "When and where we meet",
      text: "Guests are welcome. A member will introduce you and answer your questions.",
      tone: "navy",
      buttons: [visit, { label: "View club calendar", href: "calendar:", look: "line" }],
    },
  },
  calendar: {
    name: "Calendar",
    about: "The club calendar with topics and minutes",
    group: "From the club",
    fields: ["title", "text"],
    controls: [...common, "titleSize"],
    lightOnly: true,
    source: { name: "Calendar", href: "/admin/calendar" },
    start: { title: "Club calendar", text: "Choose a day to see its topic, agenda, and minutes." },
  },
  projects: {
    name: "Projects",
    about: "Your service projects, newest first",
    group: "From the club",
    fields: ["title", "text", "buttons", "count"],
    controls: [...common, "head", "columns", "height", "round", "titleSize"],
    lightOnly: true,
    source: { name: "Projects", href: "/admin/content?show=projects" },
    start: { title: "Recent projects", columns: 2, count: 2, height: 500 },
  },
  news: {
    name: "News",
    about: "Stories and announcements, newest first",
    group: "From the club",
    fields: ["title", "text", "buttons", "count", "filter"],
    controls: [...common, "head", "titleSize"],
    lightOnly: true,
    source: { name: "News", href: "/admin/content?show=news" },
    start: { title: "News from the club", buttons: [{ label: "View all news", href: "/news", look: "line" }] },
  },
  officers: {
    name: "Officers",
    about: "Names, roles and photos of the officers",
    group: "From the club",
    fields: ["title", "text"],
    controls: [...common, "columns", "round", "titleSize"],
    source: { name: "Officers", href: "/admin/content/officers" },
    start: { title: "Who leads the club", columns: 2, round: 12 },
  },
  partners: {
    name: "Partners",
    about: "The groups you serve with",
    group: "From the club",
    fields: ["title", "text"],
    controls: [...common, "split", "flip", "titleSize"],
    source: { name: "Partners", href: "/admin/content/partners" },
    start: { title: "Groups we serve with" },
  },
  form: {
    name: "Form",
    about: "RSVP, volunteer or contact form",
    group: "From the club",
    fields: ["title", "text", "form", "items"],
    controls: [...common, "split", "flip", "titleSize"],
    item: ["title", "text"],
    itemName: "row",
    lightOnly: true,
    start: { title: "Tell us you’re coming", text: "We’ll reply with the exact date and directions to the venue." },
  },
  card: {
    name: "Membership card",
    about: "The planned club card beside text",
    group: "From the club",
    fields: ["title", "text", "items", "buttons"],
    controls: [...common, "split", "flip", "titleSize"],
    item: ["title", "text"],
    itemName: "row",
    start: {
      title: "A simpler way to stay connected",
      text: "Describe what members can do.",
      items: [sample("Member Area", "Describe it here.")],
      buttons: [{ label: "Member login", href: "/member-login", look: "gold" }],
    },
  },
  /* The opening of a news story or a project. Each has exactly one, and it also feeds the lists and the calendar. */
  leadStory: { name: "Story", about: "", group: "", fields: ["title", "category", "date", "photo", "text"], controls: ["height", "round", "titleSize", "textSize"] },
  leadProject: { name: "Project", about: "", group: "", fields: ["title", "note", "category", "date", "place", "photo", "text", "buttons"], controls: ["height", "shade", "titleSize", "textSize"] },
};

export const isLead = (section: { type: string }) => section.type === "leadStory" || section.type === "leadProject";

export const newId = () => Math.random().toString(36).slice(2, 10);
export const make = (type: string, more: Partial<Section> = {}): Section => ({ ...blank, id: newId(), type, ...more });
export const fresh = (type: string) => make(type, structuredClone(kinds[type].start ?? {}));

/* Checking */

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
const record = (value: unknown) => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {});
const words = (value: unknown, limit: number) => (typeof value === "string" ? value.slice(0, limit) : "");
const link = (value: unknown) => (value === "calendar:" ? value : cleanText("href", words(value, 500)));
const oneOf = (list: string[], value: unknown, other: string) => (list.includes(value as string) ? (value as string) : other);
const day = (value: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(words(value, 10)) ? (value as string) : "");
const percent = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : 50);

function fitPhoto(value: unknown): Picture {
  const source = record(value);
  return { src: cleanText("src", words(source.src, 200)), alt: words(source.alt, 500), focus: percent(source.focus), x: percent(source.x) };
}

function fitSection(value: unknown): Section | null {
  const source = record(value);
  const type = words(source.type, 30);
  if (!Object.hasOwn(kinds, type)) return null;
  const result: Record<string, unknown> = { type, id: /^[a-z0-9]{1,16}$/.test(words(source.id, 20)) ? source.id : newId() };
  for (const [key, initial] of Object.entries(blank)) {
    const given = source[key];
    if (key === "type" || key === "id") continue;
    else if (key === "photo") result[key] = fitPhoto(given);
    else if (key === "anchor") result[key] = slug(words(given, 60));
    else if (key === "date") result[key] = day(given);
    else if (key === "hideOn") result[key] = ["phone", "tablet", "desktop"].filter((name) => Array.isArray(given) && given.includes(name));
    else if (key === "buttons")
      result[key] = (Array.isArray(given) ? given.slice(0, 6) : []).map(record).map((item) => ({ label: words(item.label, 80), href: link(item.href), look: oneOf(choices.look, item.look, "gold") }));
    else if (key === "items")
      result[key] = (Array.isArray(given) ? given.slice(0, 60) : [])
        .map(record)
        .map((item) => ({
          title: words(item.title, 300),
          text: words(item.text, 3000),
          label: words(item.label, 80),
          href: link(item.href),
          date: day(item.date),
          icon: oneOf(choices.icon, item.icon, ""),
          photo: fitPhoto(item.photo),
        }));
    else if (key in choices) result[key] = oneOf(choices[key as keyof typeof choices], given, initial as string);
    else if (key in limits) result[key] = typeof given === "number" && Number.isFinite(given) ? Math.min(limits[key][1], Math.max(limits[key][0], Math.round(given))) : initial;
    else if (typeof initial === "boolean") result[key] = typeof given === "boolean" ? given : initial;
    else result[key] = words(given, key === "text" ? 20000 : 1000);
  }
  return result as Section;
}

/** Keeps only what a page may contain, so damaged or hostile data can't break the site. */
export function fitPage(value: unknown, kind: PageKind): Page {
  const source = record(value);
  const used = new Set<string>();
  const lead = kind === "story" ? "leadStory" : kind === "project" ? "leadProject" : "";
  let sections = (Array.isArray(source.sections) ? source.sections.slice(0, 60) : []).map(fitSection).filter((section) => section !== null);
  const first = sections.find((section) => section.type === lead);
  sections = sections.filter((section) => !isLead(section));
  if (lead) sections.unshift({ ...(first ?? make(lead)), hidden: false });
  for (const section of sections) {
    while (used.has(section.id)) section.id = newId();
    used.add(section.id);
  }
  return { title: words(source.title, 200), description: words(source.description, 400), sections };
}

/* The pages as they were before anyone used the editor, built from the content saved so far. */

const entry = (item: { title: string; text: string; link?: { label: string; href: string } }) => sample(item.title, item.text, { label: item.link?.label ?? "", href: item.link?.href ?? "" });
const gold = (label: string, href: string): Button => ({ label, href, look: "gold" });
const line = (label: string, href: string): Button => ({ label, href, look: "line" });
const hero = (title: string, text: string, picture?: Picture, buttons: Button[] = []) => make("hero", { title, text, photo: picture ?? noPhoto, buttons, top: 112, bottom: 64, height: 600 });
const icons = ["wheel", "handshake", "people", "star"];

export function originalPages(content: Content): Record<string, Page> {
  const { home, settings, ourClub, officers, president, rotaract, service, partners, volunteer, events, membership, guide, news, contact, pages } = content;
  const page = (title: string, sections: Section[], description = ""): Page => ({ title, description, sections: sections.map((section, i) => ({ ...section, id: `s${i + 1}` })) });
  const values = make("columns", { items: home.values.map(entry), top: 0 });

  return {
    "/": page("", [
      make("slideshow", { title: home.headline, text: settings.description, titleSize: "xl", height: 772, items: home.slides.map((slide) => sample(slide.title, slide.text, { date: slide.date, photo: slide.photo })) }),
      make("icons", { items: home.highlights.map((item, i) => sample(item.title, item.text, { icon: icons[i % 4] })), note: home.highlightsNote, columns: 4, top: 40, bottom: 36 }),
      make("media", { title: home.about.title, text: home.about.text, photo: home.about.photo, buttons: [line("Learn about our club", "/our-club")], split: 39, height: 560, bottom: 64 }),
      values,
      make("projects", { title: home.service.title, text: home.service.text, buttons: [gold("See our projects", "/service")], head: "side", count: 2, columns: 2, height: 500, top: 0, bottom: 56 }),
      make("rows", { items: service.ways.map(entry), top: 0 }),
      make("meeting", { title: home.meetings.title, text: home.meetings.text, tone: "navy", buttons: [visit, line("View club calendar", "calendar:")] }),
      make("steps", { title: home.membership.title, text: home.membership.text, buttons: [visit, line("How to join", "/membership#how-to-join")], items: membership.steps.map(entry), detail: false }),
      make("card", { title: home.members.title, text: home.members.text, items: home.members.tools.map(entry), buttons: [gold("Member login", "/member-login"), line("Learn about NFC cards", "/nfc-cards")], top: 0 }),
      make("news", { title: home.news.title, text: home.news.text, buttons: [line("View all news", "/news")], head: "side", top: 0 }),
    ]),
    "/our-club": page("Our Club", [
      hero(ourClub.title, ourClub.intro, ourClub.photo, [visit, line("Meet the officers", "/our-club/officers")]),
      make("story", { title: ourClub.story.title, text: ourClub.story.text, textSize: "l", bottom: 72 }),
      values,
      make("rows", { title: ourClub.moreTitle, items: ourClub.more.map(entry), top: 0 }),
      make("meeting", { title: "The easiest way to know us is to join us for a meeting.", tone: "navy", buttons: [gold("Tell us you’re coming", "/events#rsvp")] }),
    ]),
    "/our-club/officers": page("Club Officers", [hero(officers.title, officers.intro, undefined, [gold("Contact the club", "/contact")]), make("officers", { columns: 2, round: 12, top: 0 })]),
    "/our-club/presidents-message": page("President’s Message", [
      hero(president.title, president.intro),
      make("letter", {
        text: president.message || `The president’s message for the ${president.rotaryYear} Rotary year will be published here soon. Until then, come and meet us at a club meeting.`,
        note: president.name ? `${president.name}\nPresident, ${president.rotaryYear}` : "",
        photo: president.photo,
        buttons: [visit],
        split: 38,
        textSize: "l",
        top: 0,
      }),
    ]),
    "/our-club/rotaract": page("Our Rotaract Club", [
      hero(rotaract.title, rotaract.intro, rotaract.photo),
      make("text", {
        text: rotaract.body,
        textSize: "l",
        top: rotaract.photo.src ? 108 : 0,
        buttons: [gold("Ask about joining", "/contact?about=rotaract"), line("See it in the district directory", "https://rotary-district-3820.vercel.app/clubs/rotaract-ub-lipa-prime")],
      }),
    ]),
    "/service": page("Service Projects", [
      hero(service.title, service.intro, service.photo, [gold("Volunteer with us", "/service/volunteer"), line("Partner on a project", "/service/partners")]),
      make("projects", { title: service.projectsTitle, anchor: "projects", count: 0, columns: 2, height: 500 }),
      make("rows", { title: service.waysTitle, items: service.ways.map(entry), top: 0 }),
      make("details", { title: partners.title, text: partners.intro, tone: "navy", buttons: [gold("Start a conversation", "/contact?about=project")], items: partners.ask.map(entry) }),
    ]),
    "/service/partners": page("Community Partners", [
      hero(partners.title, partners.intro, undefined, [gold("Start a conversation", "/contact?about=project")]),
      make("details", { title: partners.askTitle, items: partners.ask.map(entry), top: 0, bottom: 72 }),
      make("partners", { title: partners.listTitle, top: 0 }),
    ]),
    "/service/volunteer": page("Volunteer", [hero(volunteer.title, volunteer.intro), make("form", { title: volunteer.waysTitle, form: "volunteer", items: volunteer.ways.map(entry), flip: true, top: 0 })]),
    "/events": page("Meetings & Events", [
      hero(events.title, events.intro, events.photo, [gold("Visit a meeting", "#visit"), line("View club calendar", "calendar:")]),
      make("calendar", { title: events.calendar.title, text: events.calendar.text, anchor: "calendar" }),
      make("meeting", { title: events.visit.title, text: events.visit.text, anchor: "visit", tone: "navy" }),
      make("form", { title: events.rsvp.title, text: events.rsvp.text, anchor: "rsvp" }),
    ]),
    "/events/calendar": page("Club Calendar", [hero(events.calendar.title, events.calendar.text), make("calendar", { top: 0 })]),
    "/membership": page("Membership", [
      hero(membership.title, membership.intro, membership.photo, [visit, line("How to join", "#how-to-join")]),
      make("columns", { title: membership.reasonsTitle, items: membership.reasons.map(entry), columns: 2 }),
      make("steps", {
        title: membership.joinTitle,
        text: membership.joinText,
        note: "Not from Lipa City? Rotary International can connect you with a club near you.",
        anchor: "how-to-join",
        items: membership.steps.map(entry),
        top: 0,
        buttons: [gold("Ask about membership", "/contact?about=membership"), { label: "Find a club on rotary.org", href: "https://www.rotary.org/en/get-involved/join", look: "text" }],
      }),
      make("details", { title: guide.title, text: guide.intro, tone: "navy", items: guide.steps.slice(0, 3).map(entry), buttons: [line("Open the guide", "/membership/new-member-guide")] }),
    ]),
    "/membership/new-member-guide": page("New Member Guide", [
      hero(guide.title, guide.intro, undefined, [gold("Go to My Rotary", "https://my.rotary.org"), line("Who to ask", "/our-club/officers")]),
      make("rows", { items: guide.steps.map(entry), top: 0 }),
    ]),
    "/news": page("News", [hero(news.title, news.intro, undefined, [line("Share a story with us", "/contact?about=other")]), make("news", { count: 0, filter: true, top: 0 })]),
    "/contact": page("Contact", [hero(contact.title, contact.intro), make("form", { form: "contact", flip: true, split: 48, top: 0 })]),
    ...Object.fromEntries(
      pages.items.map((item) => [
        `/${item.slug}`,
        page(
          item.title,
          [
            hero(item.title, item.intro, item.photo),
            make("text", { text: item.body, textSize: "l", card: item.showMembershipCard, top: item.photo.src ? 108 : 0, buttons: item.link.href ? [gold(item.link.label, item.link.href)] : [] }),
          ],
          item.intro,
        ),
      ]),
    ),
  };
}

export const moreNews = () => make("news", { title: "More from the club", buttons: [line("View all news", "/news")], top: 0 });
export const projectButtons = () => [gold("Volunteer with us", "/service/volunteer"), line("All projects", "/service#projects")];

export function originalStory(item: Content["news"]["items"][number]): Page {
  return {
    title: item.title,
    description: item.body.slice(0, 160),
    sections: [make("leadStory", { id: "s1", title: item.title, text: item.body, category: item.category, date: item.date, photo: item.photo, height: 620, textSize: "l" }), { ...moreNews(), id: "s2" }],
  };
}

export function originalProject(item: Content["projects"]["items"][number]): Page {
  return {
    title: item.title,
    description: item.summary,
    sections: [
      make("leadProject", {
        id: "s1",
        title: item.title,
        note: item.summary,
        text: item.body,
        category: item.area,
        date: item.date,
        place: item.place,
        photo: item.photo,
        height: 600,
        textSize: "l",
        buttons: projectButtons(),
      }),
    ],
  };
}

/** What lists and the calendar need to know about a story or a project. */
export function storyOf(path: string, page: Page): Content["news"]["items"][number] {
  const lead = page.sections[0];
  return { slug: path.split("/").pop()!, category: lead.category, title: lead.title, date: lead.date, photo: lead.photo, body: lead.text };
}
export function projectOf(path: string, page: Page): Content["projects"]["items"][number] {
  const lead = page.sections[0];
  return { slug: path.split("/").pop()!, title: lead.title, area: lead.category, date: lead.date, place: lead.place, summary: lead.note, photo: lead.photo, body: lead.text };
}

/** The name shown in lists of pages. */
export const nameOfPage = (path: string, page: Page) => (path === "/" ? "Homepage" : page.title || page.sections.find((section) => section.title)?.title || "Untitled");

/** Pages that menus, forms or the law rely on. They can be edited but not removed. */
const fixed = new Set(Object.keys(originalPages(defaults)));
export const builtIn = (path: string) => fixed.has(path);
