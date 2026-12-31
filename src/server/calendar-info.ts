import "server-only";
import { scheduleText } from "@/lib/dates";
import { getContent } from "./content";

export async function calendarInfo() {
  const { settings, events } = await getContent();
  return { schedule: scheduleText(settings.meeting), exactDays: settings.meeting.weekday !== "", monthlyFocus: events.monthlyFocus.map((item) => item.focus) };
}
