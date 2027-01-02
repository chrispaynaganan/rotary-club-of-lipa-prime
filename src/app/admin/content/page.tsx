import Link from "next/link";
import { AdminShell } from "@/components/admin/shell";
import { NewButton } from "@/components/admin/new-button";
import { SectionView, type Site } from "@/components/sections";
import { can } from "@/lib/access";
import { longDate } from "@/lib/dates";
import { requireArea } from "@/server/auth";
import { getSite, pageEntries, type PageEntry } from "@/server/pages";

const day = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" });

const views = {
  page: { title: "Pages", intro: "Open a page to edit it on the canvas.", add: "Add a page" },
  story: { title: "News", intro: "Stories and announcements, newest first.", add: "Write a story" },
  project: { title: "Projects", intro: "Projects also appear on the calendar once they have a date.", add: "Add a project" },
};

/** The top of a page, drawn small from the page itself. */
function Thumbnail({ entry, site }: { entry: PageEntry; site: Site }) {
  const visible = entry.page.sections.filter((section) => !section.hidden).slice(0, 2);
  return (
    <div
      aria-hidden
      inert
      className="squircle @container relative aspect-16/9 overflow-hidden rounded-xl max-sm:w-20 max-sm:shrink-0 max-sm:rounded-lg bg-page ring-1 ring-black/8 transition-shadow duration-200 group-hover:shadow-lg group-hover:ring-2 group-hover:ring-azure"
    >
      <div className="small-page absolute top-0 left-0 font-serif text-black">
        {visible.map((section, i) => (
          <SectionView key={section.id} section={section} site={site} path={entry.path} first={i === 0} />
        ))}
      </div>
    </div>
  );
}

export default async function ContentList({ searchParams }: { searchParams: Promise<{ show?: string | string[]; add?: string }> }) {
  const { show, add } = await searchParams;
  const user = await requireArea("content");
  const kind = show === "news" ? "story" : show === "projects" ? "project" : "page";
  const view = views[kind];
  const [site, all] = await Promise.all([getSite(), pageEntries()]);
  const entries = all.filter((entry) => entry.kind === kind);
  if (kind !== "page") entries.sort((a, b) => b.page.sections[0].date.localeCompare(a.page.sections[0].date));
  return (
    <AdminShell
      user={user}
      title={view.title}
      intro={can(user, "content", "edit") ? view.intro : "You can look at everything here. Ask an owner if you need to edit."}
      actions={can(user, "content", "edit") && <NewButton key={kind} kind={kind} label={view.add} start={add === "1"} />}
    >
      <ul className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-3 sm:gap-y-5 xl:grid-cols-5">
        {entries.map((entry) => (
          <li key={entry.path} className="group relative max-sm:flex max-sm:min-h-14 max-sm:items-center max-sm:gap-3.5">
            <Thumbnail entry={entry} site={site} />
            <div className="min-w-0 flex-1 text-sm">
              <span className="flex items-baseline justify-between gap-2 sm:mt-2.5">
                <Link href={`/admin/editor?page=${encodeURIComponent(entry.path)}`} className="truncate font-medium after:absolute after:inset-0">
                  {entry.name}
                </Link>
                {entry.state !== "live" && <span className="squircle shrink-0 rounded-md bg-gold/20 px-1.5 py-0.5 text-xs text-gold-ink">{entry.state === "draft" ? "Not published" : "Changed"}</span>}
              </span>
              <span className="block truncate text-slate">
                {kind === "page"
                  ? entry.savedAt
                    ? `Edited ${day.format(entry.savedAt)} by ${entry.savedBy}`
                    : entry.path
                  : [entry.page.sections[0].category, longDate(entry.page.sections[0].date)].filter(Boolean).join(", ") || "No date yet"}
              </span>
            </div>
          </li>
        ))}
      </ul>
      {entries.length === 0 && <p className="text-slate">Nothing here yet.</p>}
    </AdminShell>
  );
}
