import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell, Panel } from "@/components/admin/shell";
import { ButtonLink } from "@/components/ui";
import { can, isStaff } from "@/lib/access";
import { addDays, fullDate, timeRange, today } from "@/lib/dates";
import { currentUser, userCount } from "@/server/auth";
import { getContent, livePage } from "@/server/content";
import { db, hasDatabase, ready } from "@/server/db";
import { clubEvents } from "@/server/events";

const when = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default async function Overview() {
  if (!hasDatabase) redirect("/admin/setup");
  await ready();
  const user = await currentUser();
  if (!user) redirect((await userCount()) ? "/member-login" : "/admin/setup");
  if (!isStaff(user)) redirect("/members");

  const [{ settings, officers, projects }, message] = await Promise.all([getContent(), livePage("/our-club/presidents-message")]);
  const open = (path: string) => `/admin/editor?page=${encodeURIComponent(path)}`;
  const missing = [
    !settings.meeting.weekday && { text: "Choose the weekday of your regular meetings, so they appear on the calendar", href: "/admin/content/settings" },
    !settings.meeting.address && { text: "Add the venue’s street address", href: "/admin/content/settings" },
    officers.list.some((officer) => !officer.name) && { text: `Add ${officers.list.filter((officer) => !officer.name).length} officer names`, href: "/admin/content/officers" },
    message?.page.sections.some((section) => section.type === "letter" && !section.note) && { text: "Add the president’s message and name", href: open("/our-club/presidents-message") },
    ...projects.items
      .filter((project) => !project.date || !project.area)
      .slice(0, 3)
      .map((project) => ({ text: `Complete the date and area of focus of “${project.title}”`, href: open(`/service/${project.slug}`) })),
    !Object.values(settings.socials).some(Boolean) && { text: "Add the club’s Facebook page", href: "/admin/content/settings" },
    settings.showPreviewNote && { text: "Turn off the preview note once the club approves the site", href: "/admin/content/settings" },
  ].filter((item) => typeof item === "object");

  const date = today();
  const [next, activity] = await Promise.all([clubEvents(date, addDays(date, 60), { member: true }), db()`select id, at, who, what from club.activity order by id desc limit 8`]);

  return (
    <AdminShell
      user={user}
      title={`Hello, ${user.name.split(" ")[0]}`}
      intro="What needs attention, what is coming up, and what changed."
      actions={can(user, "content") && <ButtonLink href="/admin/editor">Edit the homepage</ButtonLink>}
    >
      <div className="grid items-start gap-4 xl:grid-cols-2">
        {can(user, "content") && (
          <Panel title="Still to complete">
            <ul className="-mb-2">
              {missing.length === 0 && <li className="border-t border-hairline py-4">Everything is filled in.</li>}
              {missing.map((item) => (
                <li key={item.text} className="border-t border-hairline">
                  <Link href={item.href} className="flex min-h-13 items-center py-3 leading-snug underline-offset-4 hover:underline">
                    {item.text}
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Panel title="Next 60 days">
          <ul className="-mb-2">
            {next.length === 0 && <li className="border-t border-hairline py-4">Nothing is on the calendar yet.</li>}
            {next.slice(0, 6).map((event) => (
              <li key={event.id} className="border-t border-hairline py-3">
                <p className="font-sans font-medium">{event.title}</p>
                <p className="mt-0.5 text-sm text-slate">{[fullDate(event.date), timeRange(event.start, event.end)].filter(Boolean).join(", ")}</p>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Recent changes" className="xl:col-span-2">
          <ul className="-mb-2">
            {activity.map((row) => (
              <li key={row.id} className="flex flex-wrap justify-between gap-x-8 gap-y-1 border-t border-hairline py-3 text-sm">
                <span>
                  {row.who}: {row.what}
                </span>
                <span className="text-slate">{when.format(row.at)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </AdminShell>
  );
}
