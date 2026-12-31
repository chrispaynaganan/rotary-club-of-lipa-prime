import type { Metadata } from "next";
import { ClubCalendar } from "@/components/calendar";
import { PageHero } from "@/components/page-hero";
import { wrap } from "@/components/ui";
import { calendarInfo } from "@/server/calendar-info";
import { getContent } from "@/server/content";

export const metadata: Metadata = { title: "Club Calendar" };

export default async function CalendarPage() {
  const { events } = await getContent();
  return (
    <>
      <PageHero title={events.calendar.title} intro={events.calendar.text} />
      <div className={`${wrap} pb-18 lg:pb-27`}>
        <h2 className="sr-only">Calendar</h2>
        <ClubCalendar {...await calendarInfo()} />
      </div>
    </>
  );
}
