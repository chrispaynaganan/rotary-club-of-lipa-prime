import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/shell";
import { ButtonLink } from "@/components/ui";
import { can, isStaff } from "@/lib/access";
import { addDays, fullDate, timeRange, today } from "@/lib/dates";
import { currentUser, userCount } from "@/server/auth";
import { getContent } from "@/server/content";
import { db, hasDatabase, ready } from "@/server/db";
import { clubEvents } from "@/server/events";

const when = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default async function Overview() {
  if (!hasDatabase) redirect("/admin/setup");
  await ready();
  const user = await currentUser();
  if (!user) redirect((await userCount()) ? "/member-login" : "/admin/setup");
  if (!isStaff(user)) redirect("/members");

  const { settings, officers, president, projects } = await getContent();
  const missing = [
    !settings.meeting.weekday && { text: "Choose the weekday of your regular meetings, so they appear on the calendar", href: "/admin/content/settings" },
    !settings.meeting.address && { text: "Add the venue’s street address", href: "/admin/content/settings" },
    officers.list.some((officer) => !officer.name) && { text: `Add ${officers.list.filter((officer) => !officer.name).length} officer names`, href: "/admin/content/officers" },
    !president.message && { text: "Add the president’s message", href: "/admin/content/president" },
    projects.items.some((project) => !project.date || !project.area) && { text: "Complete the dates and areas of focus of your projects", href: "/admin/content/projects" },
    !Object.values(settings.socials).some(Boolean) && { text: "Add the club’s Facebook page", href: "/admin/content/settings" },
    settings.showPreviewNote && { text: "Turn off the preview note once the club approves the site", href: "/admin/content/settings" },
  ].filter((item) => item !== false);

  const date = today();
  const [next, activity] = await Promise.all([clubEvents(date, addDays(date, 60), { member: true }), db()`select id, at, who, what from club.activity order by id desc limit 8`]);

  return (
    <AdminShell user={user} title={`Hello, ${user.name.split(" ")[0]}`} intro="What needs attention, what is coming up, and what changed." actions={<ButtonLink variant="line" href="/">View the website</ButtonLink>}>
      <div className="grid gap-x-12 gap-y-12 xl:grid-cols-2">
        {can(user, "content") && (
          <section>
            <h2 className="font-sans text-xl font-medium tracking-tight">Still to complete</h2>
            <ul className="mt-4 border-b border-hairline">
              {missing.length === 0 && <li className="border-t border-hairline py-4">Everything is filled in.</li>}
              {missing.map((item) => (
                <li key={item.text} className="border-t border-hairline">
                  <Link href={item.href} className="flex min-h-13 items-center py-3 leading-snug underline-offset-4 hover:underline">
                    {item.text}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <h2 className="font-sans text-xl font-medium tracking-tight">Next 60 days</h2>
          <ul className="mt-4 border-b border-hairline">
            {next.length === 0 && <li className="border-t border-hairline py-4">Nothing is on the calendar yet.</li>}
            {next.slice(0, 6).map((event) => (
              <li key={event.id} className="border-t border-hairline py-3">
                <p className="font-sans font-medium">{event.title}</p>
                <p className="mt-0.5 text-sm text-slate">{[fullDate(event.date), timeRange(event.start, event.end)].filter(Boolean).join(", ")}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="xl:col-span-2">
          <h2 className="font-sans text-xl font-medium tracking-tight">Recent changes</h2>
          <ul className="mt-4 border-b border-hairline">
            {activity.map((row) => (
              <li key={row.id} className="flex flex-wrap justify-between gap-x-8 gap-y-1 border-t border-hairline py-3 text-sm">
                <span>
                  {row.who}: {row.what}
                </span>
                <span className="text-slate">{when.format(row.at)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AdminShell>
  );
}
