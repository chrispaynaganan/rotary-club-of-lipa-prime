import { CalendarBoard } from "@/components/admin/calendar-board";
import { AdminShell, Panel } from "@/components/admin/shell";
import { can } from "@/lib/access";
import { isMonth, monthGrid, today } from "@/lib/dates";
import { requireArea } from "@/server/auth";
import { getContent } from "@/server/content";
import { eventRows, monthEvents } from "@/server/events";

export default async function CalendarAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const user = await requireArea("calendar");
  const date = today();
  const month = typeof query.month === "string" && isMonth(query.month) ? query.month : date.slice(0, 7);
  const days = monthGrid(month);
  const open = typeof query.open === "string" ? query.open : "";
  const [{ settings }, events, rows] = await Promise.all([getContent(), monthEvents(month, { member: true, drafts: true }), eventRows(days[0], days.at(-1)!)]);
  const { start, end, venue, weekday } = settings.meeting;
  return (
    <AdminShell user={user} title="Calendar" intro="Meetings, projects and everything else the club is doing.">
      <Panel>
        <CalendarBoard
          key={`${month}${open}`}
          month={month}
          days={days}
          events={events}
          rows={rows.map((row) => ({ ...row }))}
          today={date}
          canEdit={can(user, "calendar", "edit")}
          meeting={{ start, end, venue, isSet: weekday !== "" }}
          open={open}
          start={query.add === "1" ? date : ""}
        />
      </Panel>
    </AdminShell>
  );
}
