import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { areas, can, levelsFor, type Access, type Area, type Level, type User } from "@/lib/access";
import { db, hasDatabase, ready } from "./db";

const COOKIE = "club_session";
const DAYS = 14;

export const sha = (text: string) => createHash("sha256").update(text).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

export function sameSecret(a: string, b: string) {
  return timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
}

const derive = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) => scrypt(password.normalize("NFKC"), salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) => (error ? reject(error) : resolve(key))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(password, salt)).toString("hex")}`;
}

/** Takes the same time whether or not the account exists. */
export async function checkPassword(password: string, stored: string | null | undefined) {
  const [salt, key] = (stored ?? `${"0".repeat(32)}:${"0".repeat(128)}`).split(":");
  return timingSafeEqual(await derive(password, salt), Buffer.from(key, "hex")) && Boolean(stored);
}

export function passwordProblem(password: string) {
  if (password.length < 10) return "Use at least 10 characters.";
  if (password.length > 200) return "Use 200 characters or fewer.";
  if (/^(.)\1+$/.test(password) || /password|123456|rotary|lipaprime/i.test(password)) return "That password is too easy to guess. Try a few unrelated words.";
  return "";
}

export function cleanAccess(value: Partial<Record<string, unknown>> | null | undefined): Access {
  return Object.fromEntries(areas.map(({ key }) => [key, levelsFor(key).includes(value?.[key] as Level) ? value![key] : "none"])) as Access;
}

export async function startSession(userId: string) {
  const token = newToken();
  await db()`insert into club.sessions (token, user_id, expires_at) values (${sha(token)}, ${userId}, now() + ${`${DAYS} days`}::interval)`;
  await db()`delete from club.sessions where expires_at < now()`;
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DAYS * 86400 });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db()`delete from club.sessions where token = ${sha(token)}`;
  jar.delete(COOKIE);
}

export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !hasDatabase) return null;
  await ready();
  const [row] = await db()<User[]>`
    select u.id, u.name, u.email, u.owner, u.access, u.age_group, u.gender, u.profession, u.town
    from club.sessions s join club.users u on u.id = s.user_id
    where s.token = ${sha(token)} and s.expires_at > now() and u.active`;
  if (!row) return null;
  await db()`update club.users set last_seen = now() where id = ${row.id} and (last_seen is null or last_seen < now() - interval '10 minutes')`;
  return { ...row, access: cleanAccess(row.access) };
});

/** Every admin page and every change goes through one of these checks on the server. */
export async function requireUser() {
  return (await currentUser()) ?? redirect("/member-login");
}

export async function requireArea(area: Area, level: "view" | "edit" = "view") {
  const user = await requireUser();
  if (!can(user, area, level)) redirect("/members");
  return user;
}

export async function requireOwner() {
  const user = await requireUser();
  if (!user.owner) redirect("/members");
  return user;
}

export async function clientAddress() {
  const list = await headers();
  return list.get("x-real-ip") ?? list.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}

/** Blocks repeated guesses for 15 minutes. A shared connection, such as the club's Wi-Fi, gets more tries than one account. */
export async function tooManyAttempts(...keys: string[]) {
  await db()`delete from club.attempts where at < now() - interval '15 minutes'`;
  const rows = await db()<{ who: string; n: number }[]>`select who, count(*)::int as n from club.attempts where who in ${db()(keys.map(sha))} group by who`;
  return keys.some((key) => (rows.find((row) => row.who === sha(key))?.n ?? 0) >= (key.startsWith("address:") ? 40 : 8));
}

export async function recordAttempt(...keys: string[]) {
  await db()`insert into club.attempts ${db()(keys.map((key) => ({ who: sha(key) })))}`;
}

export const userCount = async () => (await db()<{ n: number }[]>`select count(*)::int as n from club.users`)[0].n;
