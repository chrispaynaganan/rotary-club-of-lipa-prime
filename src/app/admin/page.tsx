import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHead } from "@/components/admin/head";
import { Menu } from "@/components/admin/menu";
import { AdminShell, Panel } from "@/components/admin/shell";
import { Icon, type IconName } from "@/components/editor/kit";
import { buttonClass } from "@/components/ui";
import { can, isStaff } from "@/lib/access";
import { addDays, fullDate, longDate, months, timeRange, today } from "@/lib/dates";
import { missing, type ClubEvent } from "@/lib/events";
import { currentUser, userCount } from "@/server/auth";
import { getContent, livePage } from "@/server/content";
import { hasDatabase, ready } from "@/server/db";
import { clubEvents } from "@/server/events";
import { pageEntries } from "@/server/pages";

const when = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

const eventLink = (event: ClubEvent) => `/admin/calendar?month=${event.date.slice(0, 7)}&open=${encodeURIComponent(event.id)}`;

export default async function Home() {
  if (!hasDatabase) redirect("/admin/setup");
  await ready();
  const user = await currentUser();
  if (!user) redirect((await userCount()) ? "/member-login" : "/admin/setup");
  if (!isStaff(user)) redirect("/members");

  const mayWrite = can(user, "content", "edit");
  const mayPlan = can(user, "calendar", "edit");
  const date = today();
  const [{ settings, officers, projects }, message, next, pages] = await Promise.all([
    getContent(),
    livePage("/our-club/presidents-message"),
    clubEvents(date, addDays(date, 60), { member: true }),
    can(user, "content") ? pageEntries() : [],
  ]);
  const open = (path: string) => `/admin/editor?page=${encodeURIComponent(path)}`;

  const fresh: { name: string; href: string; icon: IconName; show: boolean }[] = [
    { name: "Meeting or event", href: "/admin/calendar?add=1", icon: "calendar", show: mayPlan },
    { name: "News story", href: "/admin/content?show=news&add=1", icon: "text", show: mayWrite },
    { name: "Project", href: "/admin/content?show=projects&add=1", icon: "photo", show: mayWrite },
    { name: "Page", href: "/admin/content?add=1", icon: "pages", show: mayWrite },
    { name: "Account", href: "/admin/people?add=1", icon: "people", show: user.owner },
  ];

  const unnamed = officers.list.filter((officer) => !officer.name).length;
  const unfinished = projects.items.filter((project) => !project.date || !project.area);
  const setup = [
    { text: "Set the day the club meets", go: "Choose the day", why: "Every regular meeting then shows on the calendar", href: "/admin/content/settings#meeting", done: settings.meeting.weekday !== "" },
    { text: "Add the venue’s street address", go: "Add the address", why: "So guests can find you", href: "/admin/content/settings#meeting", done: settings.meeting.address !== "" },
    {
      text: unnamed ? `Add the names of ${unnamed} ${unnamed === 1 ? "officer" : "officers"}` : "Add the officers’ names",
      go: "Add the names",
      why: "People like to know who leads the club",
      href: "/admin/content/officers",
      done: unnamed === 0,
    },
    {
      text: "Add the president’s message",
      go: "Write the message",
      why: "A few sentences is enough",
      href: open("/our-club/presidents-message"),
      done: !message?.page.sections.some((section) => section.type === "letter" && !section.note),
    },
    {
      text: unfinished.length ? `Finish “${unfinished[0].title}”` : "Finish the project details",
      go: "Open the project",
      why: "It still needs a date or an area of focus",
      href: unfinished.length ? open(`/service/${unfinished[0].slug}`) : "/admin/content?show=projects",
      done: unfinished.length === 0,
    },
    { text: "Link the club’s Facebook page", go: "Add the link", why: "It appears at the bottom of every page", href: "/admin/content/settings#socials", done: Object.values(settings.socials).some(Boolean) },
  ];
  const left = setup.filter((item) => !item.done);
  const done = setup.length - left.length;
  const drafts = pages.filter((page) => page.state !== "live");

  const due = mayPlan ? next.find((event) => event.date <= addDays(date, 14) && missing(event, date)) : undefined;

  /** The one thing worth doing next: setting up first, then unpublished work, then the next meeting. */
  const job =
    mayWrite && left.length
      ? { title: left[0].text, why: `${left[0].why}.`, go: left[0].go, href: left[0].href }
      : mayWrite && drafts.length
        ? { title: `${drafts[0].name} is waiting to publish`, why: "Visitors can’t see the changes yet.", go: "Look and publish", href: open(drafts[0].path) }
        : due
          ? { title: `Add the topic for ${longDate(due.date).split(",")[0]}`, why: "Members like to know what the meeting is about.", go: "Add the topic", href: eventLink(due) }
          : null;
  const waiting = job && !left.length ? drafts.slice(1) : drafts;

  const list = "-mx-3 -my-1.5";
  const row = "squircle flex min-h-14 items-center justify-between gap-4 rounded-xl px-3 py-2 transition-colors hover:bg-black/4";
  const arrow = <Icon name="right" className="size-4 text-slate" />;

  return (
    <AdminShell user={user}>
      <PageHead
        title={`Hello, ${user.name.split(" ")[0]}`}
        action={
          fresh.some((item) => item.show) && (
            <Menu
              look="squircle inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4.5 text-sm font-medium shadow-sm shadow-navy/10 transition hover:shadow-md active:scale-97"
              label={
                <>
                  <Icon name="plus" />
                  New
                </>
              }
              items={fresh.filter((item) => item.show).map(({ name, href, icon }) => ({ name, href, icon }))}
            />
          )
        }
      />

      <section aria-label="Next" className="squircle relative grid overflow-clip rounded-3xl bg-white shadow-sm shadow-navy/5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col items-start p-6 md:min-h-92 md:p-9">
          {job ? (
            <>
              {left.length > 0 && mayWrite && (
                <div className="mb-6 w-full max-w-80">
                  <p className="text-sm text-slate">
                    Setting up, {done} of {setup.length} done
                  </p>
                  <div aria-hidden className="mt-2 flex gap-1">
                    {setup.map((_, i) => (
                      <span key={i} className={`h-1.5 flex-1 rounded-full ${i < done ? "bg-azure" : "bg-black/10"}`} />
                    ))}
                  </div>
                </div>
              )}
              <h2 className="max-w-112 text-2xl leading-tight font-semibold tracking-tight md:text-4xl md:leading-tight">{job.title}</h2>
              <p className="mt-2.5 max-w-96 text-slate">{job.why}</p>
              <Link href={job.href} className={`${buttonClass()} mt-6`}>
                {job.go}
              </Link>
              {left.length > 1 && mayWrite && (
                <details className="group mt-auto w-full pt-6 text-sm">
                  <summary className="squircle -ml-3 inline-flex min-h-10 cursor-pointer list-none items-center gap-1.5 rounded-xl px-3 text-slate transition-colors hover:bg-black/4 hover:text-black">
                    {left.length - 1} more after this
                    <Icon name="down" className="size-4 transition-transform duration-150 group-open:rotate-180" />
                  </summary>
                  <ul className="-mx-3 mt-1">
                    {left.slice(1).map((item) => (
                      <li key={item.text}>
                        <Link href={item.href} className="squircle flex min-h-11 items-center justify-between gap-4 rounded-xl px-3 transition-colors hover:bg-black/4">
                          {item.text}
                          {arrow}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </>
          ) : (
            <>
              <h2 className="text-2xl leading-tight font-semibold tracking-tight md:text-4xl">Everything is up to date.</h2>
              <p className="mt-2.5 max-w-96 text-slate">{next[0] ? `Next is ${next[0].title} on ${fullDate(next[0].date)}.` : "Nothing is planned for the next 60 days."}</p>
            </>
          )}
        </div>
        <div className="relative min-h-44 max-md:order-first">
          <Image src="/photos/clean-up.jpg" alt="Club members at the coastal clean-up" fill preload sizes="(width < 48rem) 100vw, 44rem" className="object-cover object-[50%_30%]" />
        </div>
      </section>

      <div className={`mt-4 grid items-start gap-4 ${waiting.length ? "lg:grid-cols-2" : ""}`}>
        <Panel
          title="Coming up"
          action={
            can(user, "calendar") && (
              <Link href="/admin/calendar" className="squircle -my-2 -mr-3 grid min-h-9 place-items-center rounded-xl px-3 text-sm text-azure transition-colors hover:bg-azure/8">
                Open the calendar
              </Link>
            )
          }
        >
          {next.length === 0 ? (
            <p className="text-sm text-slate">Nothing is planned for the next 60 days.</p>
          ) : (
            <ul className={`${list} ${waiting.length ? "" : "grid lg:grid-cols-3"}`}>
              {next.slice(0, 3).map((event) => {
                const text = (
                  <span className="flex items-center gap-4">
                    <span className="w-10 shrink-0 text-center">
                      <span className="block text-xs text-slate">{months[Number(event.date.slice(5, 7)) - 1].slice(0, 3)}</span>
                      <span className="block text-xl leading-tight font-semibold tabular-nums">{Number(event.date.slice(8))}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{event.title}</span>
                      <span className="block text-sm text-slate">{[fullDate(event.date).split(",")[0], timeRange(event.start, event.end)].filter(Boolean).join(", ")}</span>
                    </span>
                  </span>
                );
                return (
                  <li key={event.id}>
                    {can(user, "calendar") ? (
                      <Link href={eventLink(event)} className={row}>
                        {text}
                      </Link>
                    ) : (
                      <div className="px-3 py-2">{text}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        {waiting.length > 0 && (
          <Panel title="Waiting to publish">
            <ul className={list}>
              {waiting.slice(0, 3).map((page) => (
                <li key={page.path}>
                  <Link href={open(page.path)} className={row}>
                    <span>
                      <span className="block text-sm font-medium">{page.name}</span>
                      <span className="block text-sm text-slate">{page.savedAt ? `Changed ${when.format(page.savedAt)} by ${page.savedBy}` : "Not on the website yet"}</span>
                    </span>
                    {arrow}
                  </Link>
                </li>
              ))}
            </ul>
            {waiting.length > 3 && (
              <Link href="/admin/content?state=waiting" className="mt-3 inline-grid min-h-9 place-items-center text-sm text-azure hover:underline">
                See all {waiting.length}
              </Link>
            )}
          </Panel>
        )}
      </div>
    </AdminShell>
  );
}
