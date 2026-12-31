import "server-only";
import { addDays, longDate, monthName, today } from "@/lib/dates";
import { db, ready } from "./db";

export const ranges = [
  { key: "7", name: "7 days" },
  { key: "30", name: "30 days" },
  { key: "90", name: "3 months" },
  { key: "365", name: "12 months" },
];

export type Count = { name: string; n: number };

const countries = new Intl.DisplayNames(["en"], { type: "region" });
const languages = new Intl.DisplayNames(["en"], { type: "language" });
const named = (names: Intl.DisplayNames, code: string) => {
  try {
    return code ? (names.of(code) ?? code) : "Unknown";
  } catch {
    return "Unknown";
  }
};

/** Fewer answers than this could point to one person, so nothing is shown. */
export const MIN_ANSWERS = 5;

export async function getInsights(days: number) {
  await ready();
  const sql = db();

  const end = today();
  const start = addDays(end, 1 - days);
  const before = addDays(start, -days);
  const local = sql`(at at time zone 'Asia/Manila')::date`;
  const current = sql`${local} between ${start} and ${end}`;

  const totals = (from: string, to: string) => sql<{ visitors: number; views: number; seconds: number; members: number }[]>`
    select count(distinct visitor)::int as visitors, count(*)::int as views,
      coalesce(round(avg(seconds) filter (where seconds > 0)), 0)::int as seconds, count(distinct visitor) filter (where member)::int as members
    from club.visits where ${local} between ${from} and ${to}`;
  const top = (column: string, limit = 8) => sql<Count[]>`
    select ${sql(column)} as name, count(distinct visitor)::int as n from club.visits where ${current} group by 1 order by n desc, name limit ${limit}`;
  const answers = (column: string) => sql<Count[]>`select ${sql(column)} as name, count(*)::int as n from club.users where active and ${sql(column)} <> '' group by 1 order by n desc, name limit 12`;

  const unit = days <= 31 ? "day" : days <= 100 ? "week" : "month";
  const [[now], [then], daily, pages, sources, country, city, device, browser, system, language, age, gender, profession, town, [{ people }]] = await Promise.all([
    totals(start, end),
    totals(before, addDays(start, -1)),
    sql<{ day: string; n: number; views: number }[]>`select ${local}::text as day, count(distinct visitor)::int as n, count(*)::int as views from club.visits where ${current} group by 1`,
    sql<(Count & { seconds: number })[]>`select path as name, count(*)::int as n, coalesce(round(avg(seconds) filter (where seconds > 0)), 0)::int as seconds from club.visits where ${current} group by 1 order by n desc, name limit 12`,
    top("source"),
    top("country"),
    top("city"),
    top("device"),
    top("browser"),
    top("system"),
    top("language"),
    answers("age_group"),
    answers("gender"),
    answers("profession"),
    answers("town"),
    sql<{ people: number }[]>`select count(*)::int as people from club.users where active`,
  ]);

  // One bar per day, week, or month, so the chart never has more than 31 bars.
  const bars = new Map<string, { label: string; n: number; views: number }>();
  const byDay = new Map(daily.map((row) => [row.day, row]));
  for (let i = 0; i < days; i++) {
    const day = addDays(start, i);
    const first = unit === "week" ? addDays(start, Math.floor(i / 7) * 7) : day;
    const key = unit === "month" ? day.slice(0, 7) : first;
    const label = unit === "month" ? monthName(key) : unit === "week" ? `Week of ${longDate(key)}` : longDate(key);
    const bar = bars.get(key) ?? { label, n: 0, views: 0 };
    bar.n += byDay.get(day)?.n ?? 0;
    bar.views += byDay.get(day)?.views ?? 0;
    bars.set(key, bar);
  }

  const total = (list: Count[]) => list.reduce((sum, item) => sum + item.n, 0);
  const groups = [
    { title: "Age group", list: age },
    { title: "Gender", list: gender },
    { title: "Profession", list: profession },
    { title: "City or town", list: town },
  ].map((group) => ({ ...group, answered: total(group.list), list: total(group.list) >= MIN_ANSWERS ? group.list : [] }));

  return {
    now,
    then,
    unit,
    bars: [...bars.values()],
    pages,
    sources: sources.map((item) => ({ ...item, name: item.name || "Typed the address or used an app" })),
    countries: country.map((item) => ({ ...item, name: named(countries, item.name) })),
    cities: city.map((item) => ({ ...item, name: item.name || "Unknown" })),
    devices: device,
    browsers: browser,
    systems: system,
    languages: language.map((item) => ({ ...item, name: named(languages, item.name) })),
    members: { people, groups },
  };
}
