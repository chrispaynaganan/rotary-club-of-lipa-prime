"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { defaults, docs, type DocKey } from "@/content/defaults";
import { fitDoc } from "@/content/fit";
import { blankItem, builtIn, fitPage, fresh, make, moreNews, nameOfPage, projectButtons, type Page, type PageKind } from "@/content/sections";
import { ageGroups, areas, genders } from "@/lib/access";
import { fullDate, isDate, today } from "@/lib/dates";
import { kinds } from "@/lib/events";
import {
  checkPassword,
  cleanAccess,
  clientAddress,
  endSession,
  hashPassword,
  newToken,
  passwordProblem,
  recordAttempt,
  requireArea,
  requireOwner,
  requireUser,
  sameSecret,
  sha,
  startSession,
  tooManyAttempts,
} from "./auth";
import { livePage } from "./content";
import { db, hasDatabase, log, ready } from "./db";

export type Result = { error?: string; done?: string; link?: string };

const text = (form: FormData, name: string, limit = 200) =>
  String(form.get(name) ?? "")
    .trim()
    .slice(0, limit);
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 200;
const isId = (value: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
const refresh = () => revalidatePath("/", "layout");

/* Signing in */

export async function signIn(_: Result, form: FormData): Promise<Result> {
  if (!hasDatabase) return { error: "Member accounts aren’t switched on yet." };
  await ready();
  const email = text(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "").slice(0, 200);
  const keys = [`email:${email}`, `address:${await clientAddress()}`];
  if (await tooManyAttempts(...keys)) return { error: "Too many attempts. Wait 15 minutes, then try again." };

  const [user] = await db()`select id, password, active, owner, access from club.users where email = ${email}`;
  if (!(await checkPassword(password, user?.password)) || !user?.active) {
    await recordAttempt(...keys);
    return { error: "That email and password don’t match an account." };
  }
  await db()`delete from club.attempts where who = ${sha(keys[0])}`;
  await startSession(user.id);

  const next = text(form, "next", 300);
  if (/^\/(?![/\\])/.test(next)) redirect(next);
  redirect(user.owner || areas.some(({ key }) => cleanAccess(user.access)[key] !== "none") ? "/admin" : "/members");
}

export async function signOut() {
  await endSession();
  redirect("/");
}

/** Creates the first owner. Works once, and only with the code set in Vercel. */
export async function createOwner(_: Result, form: FormData): Promise<Result> {
  const code = process.env.SETUP_CODE ?? "";
  if (!hasDatabase || code.length < 12) return { error: "Finish the steps on this page first." };
  await ready();
  const key = `setup:${await clientAddress()}`;
  if (await tooManyAttempts(key)) return { error: "Too many attempts. Wait 15 minutes, then try again." };
  if (!sameSecret(text(form, "code"), code)) {
    await recordAttempt(key);
    return { error: "That setup code isn’t right. Check SETUP_CODE in Vercel." };
  }
  const name = text(form, "name", 100);
  const email = text(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!name || !isEmail(email)) return { error: "Enter your name and a working email address." };
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  const hash = await hashPassword(password);
  const created = await db().begin(async (sql) => {
    await sql`lock table club.users in exclusive mode`;
    return sql`insert into club.users (name, email, password, owner) select ${name}, ${email}, ${hash}, true where not exists (select 1 from club.users) returning id`;
  });
  if (!created.length) return { error: "An owner already exists. Sign in instead." };
  await log(name, "Set up the site and became its owner");
  await startSession(created[0].id);
  redirect("/admin");
}

export async function setPassword(_: Result, form: FormData): Promise<Result> {
  await ready();
  const token = text(form, "token");
  const password = String(form.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  const hash = await hashPassword(password);
  const [link] = await db()`delete from club.links where token = ${sha(token)} and expires_at > now() returning user_id`;
  if (!link) return { error: "This link has expired or was already used. Ask an owner for a new one." };
  const [user] = await db()`update club.users set password = ${hash} where id = ${link.user_id} and active returning id, name`;
  if (!user) return { error: "This account is paused. Ask an owner for help." };
  await db()`delete from club.sessions where user_id = ${user.id}`;
  await startSession(user.id);
  redirect("/members");
}

/* A member's own details */

export async function saveProfile(_: Result, form: FormData): Promise<Result> {
  const user = await requireUser();
  const name = text(form, "name", 100);
  if (!name) return { error: "Enter your name." };
  const pick = (field: string, list: readonly string[]) => (list.includes(text(form, field)) ? text(form, field) : "");
  await db()`update club.users set name = ${name}, age_group = ${pick("age_group", ageGroups)}, gender = ${pick("gender", genders)}, profession = ${text(form, "profession", 80)}, town = ${text(form, "town", 80)} where id = ${user.id}`;
  revalidatePath("/members");
  return { done: "Your details are saved." };
}

export async function changePassword(_: Result, form: FormData): Promise<Result> {
  const user = await requireUser();
  const key = `email:${user.email}`;
  if (await tooManyAttempts(key)) return { error: "Too many attempts. Wait 15 minutes, then try again." };
  const [row] = await db()`select password from club.users where id = ${user.id}`;
  if (!(await checkPassword(String(form.get("current") ?? ""), row.password))) {
    await recordAttempt(key);
    return { error: "Your current password isn’t right." };
  }
  const password = String(form.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  await db()`update club.users set password = ${await hashPassword(password)} where id = ${user.id}`;
  await db()`delete from club.sessions where user_id = ${user.id}`;
  await startSession(user.id);
  return { done: "Your password is changed. Other devices have been signed out." };
}

/* Website content */

export async function saveDoc(key: DocKey, value: unknown, version: number): Promise<Result & { version?: number; value?: unknown }> {
  const user = await requireArea("content", "edit");
  if (!Object.hasOwn(defaults, key)) return { error: "Unknown page." };
  const doc = fitDoc(key, value);
  const saved = await db().begin(async (sql) => {
    await sql`select pg_advisory_xact_lock(hashtext(${key}))`;
    const [current] = await sql`select version from club.content where key = ${key}`;
    if ((current?.version ?? 0) !== version) return null;
    await sql`insert into club.content (key, value, saved_by) values (${key}, ${sql.json(doc as never)}, ${user.name}) on conflict (key) do update set value = excluded.value, version = club.content.version + 1, saved_at = now(), saved_by = excluded.saved_by`;
    await sql`insert into club.revisions (key, value, saved_by) values (${key}, ${sql.json(doc as never)}, ${user.name})`;
    await sql`delete from club.revisions where key = ${key} and id not in (select id from club.revisions where key = ${key} order by id desc limit 50)`;
    return version + 1;
  });
  if (saved === null) return { error: "Someone else saved this page after you opened it. Copy your changes, reload, and add them again." };
  await log(user.name, `Edited ${docs.find((item) => item.key === key)!.name}`);
  refresh();
  return { done: "Saved and live on the website.", version: saved, value: doc };
}

/* Pages */

type Saved = Result & { version?: number; page?: Page };

const clash = "Someone else saved this page while you had it open. Reload to see their version.";
const folders: Record<PageKind, string> = { page: "", story: "/news", project: "/service" };
/** Addresses the site uses itself. */
const reserved = ["admin", "api", "dev", "events", "icons", "invite", "media", "member-login", "members", "news", "photos", "preview", "service"];
const isPath = (value: unknown): value is string => typeof value === "string" && /^\/([a-z0-9-]+(\/[a-z0-9-]+)*)?$/.test(value) && value.length < 200;

async function kindOf(path: string) {
  const [row] = await db()`select kind, removed from club.pages where path = ${path}`;
  return row && !row.removed ? (row.kind as PageKind) : (await livePage(path))?.kind;
}

/** Keeps unpublished changes. Visitors don't see them until the page is published. */
export async function saveDraft(path: string, value: unknown, version: number): Promise<Saved> {
  const user = await requireArea("content", "edit");
  const kind = isPath(path) ? await kindOf(path) : undefined;
  if (!kind) return { error: "This page no longer exists." };
  const page = fitPage(value, kind);
  const [row] = await db()`
    insert into club.pages (path, kind, draft, saved_by) select ${path}, ${kind}, ${db().json(page as never)}, ${user.name} where ${version} = 0
    on conflict (path) do nothing returning version`;
  const [next] = row
    ? [row]
    : await db()`update club.pages set draft = ${db().json(page as never)}, version = version + 1, removed = false, saved_at = now(), saved_by = ${user.name} where path = ${path} and version = ${version} returning version`;
  return next ? { version: next.version } : { error: clash };
}

export async function publishPage(path: string, value: unknown, version: number): Promise<Saved> {
  const user = await requireArea("content", "edit");
  const kind = isPath(path) ? await kindOf(path) : undefined;
  if (!kind) return { error: "This page no longer exists." };
  const page = fitPage(value, kind);
  if (kind !== "page" && !page.sections[0].title) return { error: "Add a title before you publish." };
  const next = await db().begin(async (sql) => {
    await sql`select pg_advisory_xact_lock(hashtext(${path}))`;
    const [current] = await sql`select version from club.pages where path = ${path}`;
    if ((current?.version ?? 0) !== version) return null;
    const json = sql.json(page as never);
    await sql`insert into club.pages (path, kind, live, saved_by, published_at) values (${path}, ${kind}, ${json}, ${user.name}, now()) on conflict (path) do update set live = excluded.live, draft = null, removed = false, version = club.pages.version + 1, saved_at = now(), saved_by = excluded.saved_by, published_at = now()`;
    await sql`insert into club.page_versions (path, value, saved_by) values (${path}, ${json}, ${user.name})`;
    await sql`delete from club.page_versions where path = ${path} and id not in (select id from club.page_versions where path = ${path} order by id desc limit 50)`;
    return version + 1;
  });
  if (next === null) return { error: clash };
  await log(user.name, `Published ${nameOfPage(path, page)}`);
  refresh();
  return { done: "Published. It’s live on the website.", version: next, page };
}

/** Goes back to the published version. */
export async function discardDraft(path: string) {
  await requireArea("content", "edit");
  if (!isPath(path)) return;
  await db()`update club.pages set draft = null, version = version + 1, saved_at = now() where path = ${path} and live is not null`;
  // A built-in page that was never published has nothing saved apart from the draft.
  await db()`delete from club.pages where path = ${path} and live is null and not removed and ${Boolean(await livePage(path))}`;
}

const layouts: Record<string, () => ReturnType<typeof make>[]> = {
  blank: () => [make("hero", { title: "", text: "", top: 112, bottom: 64 })],
  simple: () => [{ ...fresh("hero"), title: "" }, fresh("text")],
  event: () => [{ ...fresh("hero"), title: "" }, fresh("details"), { ...fresh("media"), flip: true }, fresh("form")],
  photos: () => [{ ...fresh("hero"), title: "", photo: blankItem.photo }, fresh("gallery"), fresh("banner")],
};

export async function createPage(_: Result, form: FormData): Promise<Result> {
  const user = await requireArea("content", "edit");
  const kind = text(form, "kind") as PageKind;
  const title = text(form, "title", 150);
  if (!Object.hasOwn(folders, kind)) return { error: "Choose what to add." };
  if (!title) return { error: "Enter a title." };
  const slug =
    title
      .normalize("NFD")
      .replace(/[\u0300-\u036f’']/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 70) || "page";
  const layout = text(form, "layout");
  const sections =
    kind === "story"
      ? [make("leadStory", { title, date: today(), category: "Announcement", height: 620, textSize: "l" }), moreNews()]
      : kind === "project"
        ? [make("leadProject", { title, height: 600, textSize: "l", buttons: projectButtons() })]
        : (Object.hasOwn(layouts, layout) ? layouts[layout] : layouts.blank)().map((section, i) => (i === 0 ? { ...section, title } : section));
  const page = fitPage({ title, description: "", sections }, kind);
  for (let n = 1; n < 50; n++) {
    const name = n === 1 ? slug : `${slug}-${n}`;
    const path = `${folders[kind]}/${name}`;
    if ((kind === "page" && reserved.includes(name)) || (await livePage(path))) continue;
    // An address that was removed before can be used again.
    const [row] = await db()`
      insert into club.pages (path, kind, draft, saved_by) values (${path}, ${kind}, ${db().json(page as never)}, ${user.name})
      on conflict (path) do update set kind = excluded.kind, draft = excluded.draft, live = null, removed = false, version = club.pages.version + 1, saved_at = now(), saved_by = excluded.saved_by where club.pages.removed returning path`;
    if (row) {
      await log(user.name, `Started ${title}`);
      redirect(`/admin/editor?page=${encodeURIComponent(path)}`);
    }
  }
  return { error: "That title is already used. Try another one." };
}

export async function removePage(form: FormData) {
  const user = await requireArea("content", "edit");
  const path = text(form, "path");
  const kind = isPath(path) ? await kindOf(path) : undefined;
  if (!kind || builtIn(path)) redirect("/admin/content");
  const wasLive = Boolean(await livePage(path));
  if (wasLive)
    // The row stays as a marker, so a story from the starting content doesn't come back.
    await db()`insert into club.pages (path, kind, removed, saved_by) values (${path}, ${kind}, true, ${user.name}) on conflict (path) do update set removed = true, live = null, draft = null, version = club.pages.version + 1, saved_by = excluded.saved_by`;
  else await db()`delete from club.pages where path = ${path}`;
  await log(user.name, `Removed ${path}`);
  if (wasLive) refresh();
  redirect(`/admin/content${kind === "page" ? "" : `?show=${kind === "story" ? "news" : "projects"}`}`);
}

/* Calendar */

export async function saveEvent(_: Result, form: FormData): Promise<Result & { id?: string }> {
  const user = await requireArea("calendar", "edit");
  const id = text(form, "id");
  const date = text(form, "date");
  const title = text(form, "title");
  const kind = text(form, "kind");
  if (!isDate(date)) return { error: "Choose a date." };
  if (!title) return { error: "Enter a title." };
  if (!(kinds as readonly string[]).includes(kind)) return { error: "Choose a type." };
  const time = (name: string) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(text(form, name)) ? text(form, name) : "");
  const row = {
    date,
    start_time: time("start"),
    end_time: time("end"),
    kind,
    title,
    topic: text(form, "topic", 3000),
    speaker: text(form, "speaker"),
    venue: text(form, "venue", 300),
    agenda: text(form, "agenda", 10000),
    minutes: text(form, "minutes", 60000),
    minutes_public: form.get("minutes_public") === "on",
    published: form.get("published") === "on",
  };
  if (row.start_time && row.end_time && row.end_time < row.start_time) return { error: "The end time is before the start time." };
  let saved: string;
  if (isId(id)) {
    const [found] = await db()`update club.events set ${db()(row)}, updated_at = now() where id = ${id} returning id`;
    if (!found) return { error: "This event was deleted by someone else." };
    saved = found.id;
  } else {
    saved = (await db()`insert into club.events ${db()(row)} returning id`)[0].id;
  }
  await log(user.name, `${isId(id) ? "Edited" : "Added"} ${title}, ${fullDate(date)}`);
  revalidatePath("/admin/calendar");
  return { done: "Saved.", id: saved };
}

export async function deleteEvent(id: string): Promise<Result> {
  const user = await requireArea("calendar", "edit");
  if (typeof id !== "string" || !isId(id)) return { error: "This event was already deleted." };
  const [row] = await db()`delete from club.events where id = ${id} returning title, date::text`;
  if (!row) return { error: "This event was already deleted." };
  await log(user.name, `Deleted ${row.title}, ${fullDate(row.date)}`);
  revalidatePath("/admin/calendar");
  return { done: `${row.title} deleted.` };
}

/* People: owners only */

const accessFrom = (form: FormData) => cleanAccess(Object.fromEntries(areas.map(({ key }) => [key, form.get(key)])));

async function linkFor(userId: string) {
  const token = newToken();
  await db()`delete from club.links where user_id = ${userId} or expires_at < now()`;
  await db()`insert into club.links (token, user_id, expires_at) values (${sha(token)}, ${userId}, now() + interval '7 days')`;
  return `/invite/${token}`;
}

export async function addUser(_: Result, form: FormData): Promise<Result> {
  const owner = await requireOwner();
  const name = text(form, "name", 100);
  const email = text(form, "email").toLowerCase();
  if (!name || !isEmail(email)) return { error: "Enter a name and a working email address." };
  const [user] = await db()`insert into club.users (name, email, access) values (${name}, ${email}, ${db().json(accessFrom(form))}) on conflict (email) do nothing returning id`;
  if (!user) return { error: "Someone with that email already has an account." };
  await log(owner.name, `Added ${name}`);
  revalidatePath("/admin/people");
  return { done: `${name} is added. Send them this private link so they can choose a password. It works once and expires in 7 days.`, link: await linkFor(user.id) };
}

export async function updateUser(_: Result, form: FormData): Promise<Result> {
  const owner = await requireOwner();
  const id = text(form, "id");
  const what = text(form, "what");
  if (!isId(id)) return { error: "Unknown person." };
  const [person] = await db()`select id, name, owner, active from club.users where id = ${id}`;
  if (!person) return { error: "This person was already removed." };

  if (what === "link") {
    if (!person.active) return { error: "Turn the account back on first." };
    return { done: `Send ${person.name} this private link to choose a new password. It works once and expires in 7 days.`, link: await linkFor(id) };
  }

  const makeOwner = form.get("owner") === "on";
  const losesOwner = person.owner && (what === "off" || what === "remove" || (what === "access" && !makeOwner));
  const changed = await db().begin(async (sql) => {
    await sql`lock table club.users in share row exclusive mode`;
    if (losesOwner) {
      const [{ n }] = await sql`select count(*)::int as n from club.users where owner and active and password is not null and id <> ${id}`;
      if (n === 0) return false;
    }
    if (what === "access") await sql`update club.users set access = ${sql.json(accessFrom(form))}, owner = ${makeOwner} where id = ${id}`;
    if (what === "off") await sql`update club.users set active = false where id = ${id}`;
    if (what === "on") await sql`update club.users set active = true where id = ${id}`;
    if (what === "remove") await sql`delete from club.users where id = ${id}`;
    if (what === "off") await sql`delete from club.sessions where user_id = ${id}`;
    if (what === "off") await sql`delete from club.links where user_id = ${id}`;
    return true;
  });
  if (!changed) return { error: "The site needs at least one owner who can sign in. Make someone else an owner first." };
  const done = { access: "Saved", off: "Account paused", on: "Account turned back on", remove: "Person removed" }[what];
  if (!done) return { error: "Nothing was changed." };
  await log(owner.name, `${done}: ${person.name}`);
  revalidatePath("/admin/people");
  return { done: `${done}.` };
}
