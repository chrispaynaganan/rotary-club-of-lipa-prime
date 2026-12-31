import { isStaff } from "@/lib/access";
import { clientAddress, currentUser, newToken, sha } from "@/server/auth";
import { db, hasDatabase, ready } from "@/server/db";

const done = () => new Response(null, { status: 204 });

function readDevice(agent: string) {
  const device = /iPad|Tablet|Android(?!.*Mobile)/i.test(agent) ? "Tablet" : /Mobi|iPhone|Android/i.test(agent) ? "Phone" : "Computer";
  const browser = [
    ["Facebook app", /FBAN|FBAV|FB_IAB/],
    ["Instagram app", /Instagram/],
    ["Edge", /Edg/],
    ["Samsung Internet", /SamsungBrowser/],
    ["Opera", /OPR|Opera/],
    ["Firefox", /Firefox|FxiOS/],
    ["Chrome", /Chrome|CriOS/],
    ["Safari", /Safari/],
  ].find(([, pattern]) => (pattern as RegExp).test(agent))?.[0] as string | undefined;
  const system = /iPhone|iPad|iPod/.test(agent) ? "iOS" : /Android/.test(agent) ? "Android" : /Windows/.test(agent) ? "Windows" : /Mac OS X/.test(agent) ? "macOS" : /Linux|CrOS/.test(agent) ? "Linux" : "Other";
  return { device, browser: browser ?? "Other", system };
}

function decode(text: string | null) {
  try {
    return decodeURIComponent(text ?? "").slice(0, 80);
  } catch {
    return "";
  }
}

/** Records a page view without the visitor's IP address. People who manage the site aren't counted. */
export async function POST(request: Request) {
  // Always read the message, even when it will be ignored. An unread one can hold up the browser's next request.
  const text = await request.text();
  if (!hasDatabase) return done();
  const head = request.headers;
  const agent = head.get("user-agent") ?? "";
  if (!agent || /bot|crawl|spider|preview|headless|lighthouse|monitor|curl|python/i.test(agent)) return done();
  if (head.get("origin") && new URL(head.get("origin")!).host !== head.get("host")) return done();

  if (text.length > 2000) return done();
  let body: { id?: unknown; path?: unknown; source?: unknown; seconds?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return done();
  }
  const { id, path } = body;
  if (typeof id !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id) || typeof path !== "string" || !path.startsWith("/") || /^\/(admin|invite|api)\b/.test(path)) return done();
  const seconds = Math.min(3600, Math.max(0, Math.round(Number(body.seconds)) || 0));

  const user = await currentUser();
  if (isStaff(user)) return done();
  await ready();
  const sql = db();

  // The key that hides each address changes every day and is then deleted, so visits can't be linked across days.
  await sql`insert into club.salts (day, salt) values ((now() at time zone 'Asia/Manila')::date, ${newToken()}) on conflict do nothing`;
  const [{ salt }] = await sql`select salt from club.salts where day = (now() at time zone 'Asia/Manila')::date`;
  const address = await clientAddress();
  const visitor = sha(`${salt}|${address}|${agent}`).slice(0, 24);

  const [{ busy }] = await sql`select count(*)::int > 300 as busy from club.visits where visitor = ${visitor}`;
  if (busy) return done();

  let source = "";
  try {
    source = typeof body.source === "string" && body.source ? new URL(body.source).hostname.replace(/^(www|m|l|lm)\./, "").slice(0, 100) : "";
  } catch {}

  const { device, browser, system } = readDevice(agent);
  await sql`
    insert into club.visits (id, visitor, path, source, country, region, city, device, browser, system, language, seconds, member)
    values (${id}, ${visitor}, ${path.slice(0, 200)}, ${source}, ${decode(head.get("x-vercel-ip-country"))}, ${decode(head.get("x-vercel-ip-country-region"))}, ${decode(head.get("x-vercel-ip-city"))},
      ${device}, ${browser}, ${system}, ${(head.get("accept-language") ?? "").split(/[,;-]/)[0].toLowerCase().slice(0, 8)}, ${seconds}, ${user !== null})
    on conflict (id) do update set seconds = greatest(club.visits.seconds, excluded.seconds) where club.visits.visitor = excluded.visitor`;
  await sql`delete from club.visits where at < now() - interval '13 months'`;
  await sql`delete from club.salts where day < (now() at time zone 'Asia/Manila')::date`;
  return done();
}
