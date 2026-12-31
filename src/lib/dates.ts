export const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const isDate = (text: string) => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(text) && iso(utc(text)) === text;
export const isMonth = (text: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(text);

/** Dates are plain calendar days, so all arithmetic is done in UTC to avoid shifting them. */
export const utc = (date: string) => new Date(`${date}T00:00:00Z`);
export const iso = (date: Date) => (Number.isNaN(+date) ? "" : date.toISOString().slice(0, 10));
export const addDays = (date: string, days: number) => iso(new Date(+utc(date) + days * 86400000));

export function addMonths(month: string, count: number) {
  const [year, m] = month.split("-").map(Number);
  return iso(new Date(Date.UTC(year, m - 1 + count, 1))).slice(0, 7);
}

/** Today in the Philippines. */
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());

export const monthName = (month: string) => `${months[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
export const longDate = (date: string) => (isDate(date) ? `${months[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8))}, ${date.slice(0, 4)}` : "");
export const fullDate = (date: string) => (isDate(date) ? `${weekdays[utc(date).getUTCDay()]}, ${longDate(date)}` : "");

export function clock(time: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) return "";
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]}${hour < 12 ? "am" : "pm"}`;
}
export const timeRange = (start: string, end: string) => [clock(start), clock(end)].filter(Boolean).join(" to ");

/** The six-week grid around a month, Sunday first. */
export function monthGrid(month: string) {
  const first = `${month}-01`;
  const start = addDays(first, -utc(first).getUTCDay());
  const last = addDays(`${addMonths(month, 1)}-01`, -1);
  const cells = Math.ceil((utc(first).getUTCDay() + Number(last.slice(8))) / 7) * 7;
  return Array.from({ length: cells }, (_, i) => addDays(start, i));
}

type Meeting = { weekday: string; weeks: string; start: string; end: string };
const ordinal = ["", "1st", "2nd", "3rd", "4th", "5th"];
const weekNumbers = (weeks: string) => [...new Set((weeks.match(/[1-5]/g) ?? []).map(Number))].sort();

/** "1st and 3rd Saturday, 1:00pm to 4:00pm", or "1st and 3rd week" until the day is set. */
export function scheduleText(meeting: Meeting) {
  const weeks = weekNumbers(meeting.weeks).map((n) => ordinal[n]);
  const list = weeks.length > 1 ? `${weeks.slice(0, -1).join(", ")} and ${weeks.at(-1)}` : (weeks[0] ?? "");
  return [`${list} ${weekdays.includes(meeting.weekday) ? meeting.weekday : "week"}`.trim(), timeRange(meeting.start, meeting.end)].filter(Boolean).join(", ");
}

/** Whether a day is one of the club's regular meeting days. */
export function isRegularMeeting(date: string, meeting: Meeting) {
  return weekdays[utc(date).getUTCDay()] === meeting.weekday && weekNumbers(meeting.weeks).includes(Math.ceil(Number(date.slice(8)) / 7));
}
