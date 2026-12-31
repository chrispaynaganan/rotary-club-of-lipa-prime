"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { defaults, docs, type DocKey } from "@/content/defaults";
import { fitDoc } from "@/content/fit";
import { ageGroups, areas, genders } from "@/lib/access";
import { fullDate, isDate } from "@/lib/dates";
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
import { db, hasDatabase, log, ready } from "./db";

export type Result = { error?: string; done?: string; link?: string };

const text = (form: FormData, name: string, limit = 200) => String(form.get(name) ?? "").trim().slice(0, limit);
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
  if (!user) return { error: "This account is switched off. Ask an owner for help." };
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

/* Calendar */

export async function saveEvent(_: Result, form: FormData): Promise<Result> {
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
  redirect(`/admin/calendar?month=${date.slice(0, 7)}&event=${saved}&saved=1`);
}

export async function deleteEvent(form: FormData) {
  const user = await requireArea("calendar", "edit");
  const id = text(form, "id");
  if (!isId(id)) redirect("/admin/calendar");
  const [row] = await db()`delete from club.events where id = ${id} returning title, date::text`;
  if (row) await log(user.name, `Deleted ${row.title}, ${fullDate(row.date)}`);
  redirect(`/admin/calendar?month=${row?.date.slice(0, 7) ?? ""}`);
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
    if (!person.active) return { error: "Switch the account on first." };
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
  const done = { access: "Access updated", off: "Account switched off", on: "Account switched on", remove: "Person removed" }[what];
  if (!done) return { error: "Nothing was changed." };
  await log(owner.name, `${done}: ${person.name}`);
  revalidatePath("/admin/people");
  return { done: `${done}.` };
}

