import Link from "next/link";
import { redirect } from "next/navigation";
import { HomeSearch } from "@/components/admin/home-search";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Icon, type IconName } from "@/components/editor/kit";
import { can, isStaff } from "@/lib/access";
import { addDays, fullDate, timeRange, today } from "@/lib/dates";
import { currentUser, userCount } from "@/server/auth";
import { getContent, livePage } from "@/server/content";
import { db, hasDatabase, ready } from "@/server/db";
import { clubEvents } from "@/server/events";
import { pageEntries } from "@/server/pages";

const when = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default async function Home() {
  if (!hasDatabase) redirect("/admin/setup");
  await ready();
  const user = await currentUser();
  if (!user) redirect((await userCount()) ? "/member-login" : "/admin/setup");
  if (!isStaff(user)) redirect("/members");

  const mayWrite = can(user, "content", "edit");
  const mayPlan = can(user, "calendar", "edit");
  const date = today();
  const [{ settings, officers, projects }, message, next, activity, pages] = await Promise.all([
    getContent(),
    livePage("/our-club/presidents-message"),
    clubEvents(date, addDays(date, 60), { member: true }),
    db()`select id, at, who, what from club.activity order by id desc limit 5`,
    can(user, "content") ? pageEntries() : [],
  ]);
  const open = (path: string) => `/admin/editor?page=${encodeURIComponent(path)}`;

  const tasks: { text: string; href: string; icon: IconName; show: boolean }[] = [
    { text: "Add a meeting or event", href: "/admin/calendar?add=1", icon: "calendar", show: mayPlan },
    { text: "Write a news story", href: "/admin/content?show=news&add=1", icon: "text", show: mayWrite },
    { text: "Change the homepage", href: open("/"), icon: "pages", show: mayWrite },
    { text: "Add someone", href: "/admin/people?add=1", icon: "people", show: user.owner },
  ];

  const unnamed = officers.list.filter((officer) => !officer.name).length;
  const unfinished = projects.items.filter((project) => !project.date || !project.area);
  const setup = [
    { text: "Set the day the club meets", why: "Every regular meeting then shows on the calendar", href: "/admin/content/settings#meeting", done: settings.meeting.weekday !== "" },
    { text: "Add the venue’s street address", why: "So guests can find you", href: "/admin/content/settings#meeting", done: settings.meeting.address !== "" },
    {
      text: unnamed ? `Add the names of ${unnamed} ${unnamed === 1 ? "officer" : "officers"}` : "Add the officers’ names",
      why: "People like to know who leads the club",
      href: "/admin/content/officers",
      done: unnamed === 0,
    },
    { text: "Add the president’s message", why: "A few sentences is enough", href: open("/our-club/presidents-message"), done: !message?.page.sections.some((section) => section.type === "letter" && !section.note) },
    {
      text: unfinished.length ? `Finish “${unfinished[0].title}”` : "Finish the project details",
      why: "It still needs a date or an area of focus",
      href: unfinished.length ? open(`/service/${unfinished[0].slug}`) : "/admin/content?show=projects",
      done: unfinished.length === 0,
    },
    { text: "Link the club’s Facebook page", why: "It appears at the bottom of every page", href: "/admin/content/settings#socials", done: Object.values(settings.socials).some(Boolean) },
  ];
  const left = setup.filter((item) => !item.done);
  const done = setup.length - left.length;
  const drafts = pages.filter((page) => page.state !== "live");

  const list = "-mx-3 -my-1.5";
  const row = "squircle flex min-h-14 items-center justify-between gap-4 rounded-xl px-3 py-2 transition-colors hover:bg-black/4";
  const arrow = <Icon name="right" className="size-4 text-slate" />;
  const Step = ({ item }: { item: (typeof setup)[number] }) => (
    <li>
      <Link href={item.href} className={row}>
        <span>
          <span className="block text-sm font-medium">{item.text}</span>
          <span className="block text-sm text-slate">{item.why}</span>
        </span>
        {arrow}
      </Link>
    </li>
  );

  return (
    <AdminShell user={user} title={`Hello, ${user.name.split(" ")[0]}`} intro="What would you like to do?">
      <HomeSearch types={[...(can(user, "content") ? ["page", "story", "project"] : []), ...(can(user, "calendar") ? ["event"] : []), ...(user.owner ? ["person", "change"] : [])]}>
        {tasks.some((task) => task.show) && (
          <ul className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
            {tasks
              .filter((task) => task.show)
              .map((task) => (
                <li key={task.text}>
                  <Link
                    href={task.href}
                    className="squircle flex h-full min-h-28 flex-col justify-between gap-4 rounded-2xl bg-white p-5 font-medium shadow-sm shadow-navy/5 transition duration-150 ease-out-strong hover:shadow-lg active:scale-98"
                  >
                    <Icon name={task.icon} className="size-6 text-azure" />
                    {task.text}
                  </Link>
                </li>
              ))}
          </ul>
        )}

        <div className="grid items-start gap-4 xl:grid-cols-2">
          {drafts.length > 0 && (
            <Panel title="Pick up where you left off" text="Visitors can’t see these changes until you publish them." className="xl:col-span-2">
              <ul className={list}>
                {drafts.slice(0, 3).map((page) => (
                  <li key={page.path}>
                    <Link href={open(page.path)} className={row}>
                      <span>
                        <span className="block text-sm font-medium">{page.name}</span>
                        <span className="block text-sm text-slate">
                          {[page.state === "draft" ? "Not published yet" : "Has unpublished changes", page.savedAt && `saved ${when.format(page.savedAt)} by ${page.savedBy}`].filter(Boolean).join(", ")}
                        </span>
                      </span>
                      {arrow}
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {mayWrite && left.length > 0 && (
            <Panel title="Finish setting up" text={`${done} of ${setup.length} done`}>
              <div aria-hidden className="mb-4 flex gap-1.5">
                {setup.map((_, i) => (
                  <span key={i} className={`h-1.5 flex-1 rounded-full ${i < done ? "bg-azure" : "bg-black/10"}`} />
                ))}
              </div>
              <ul className={list}>
                {left.slice(0, 3).map((item) => (
                  <Step key={item.text} item={item} />
                ))}
              </ul>
              {left.length > 3 && (
                <details className="group mt-3">
                  <summary className="squircle -mx-3 flex min-h-10 cursor-pointer list-none items-center rounded-xl px-3 text-sm text-azure group-open:hidden hover:bg-black/4">Show {left.length - 3} more</summary>
                  <ul className={list}>
                    {left.slice(3).map((item) => (
                      <Step key={item.text} item={item} />
                    ))}
                  </ul>
                </details>
              )}
            </Panel>
          )}

          <div className="grid gap-4">
            <Panel title="Coming up">
              {next.length === 0 ? (
                <p className="text-sm leading-normal text-slate">Nothing is planned for the next 60 days.{mayPlan && " Add a meeting and it shows here and on the website."}</p>
              ) : (
                <ul className={list}>
                  {next.slice(0, 3).map((event) => (
                    <li key={event.id}>
                      <Link href={`/admin/calendar?month=${event.date.slice(0, 7)}`} className={row}>
                        <span>
                          <span className="block text-sm font-medium">{event.title}</span>
                          <span className="block text-sm text-slate">{[fullDate(event.date), timeRange(event.start, event.end)].filter(Boolean).join(", ")}</span>
                        </span>
                        {arrow}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="What changed lately">
              <ul className="grid gap-3">
                {activity.map((item) => (
                  <li key={item.id} className="text-sm">
                    {item.what}
                    <span className="block text-slate">
                      {item.who}, {when.format(item.at)}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      </HomeSearch>
    </AdminShell>
  );
}
