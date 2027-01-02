import { ContentList } from "@/components/admin/content-list";
import { PageHead, Saving } from "@/components/admin/head";
import { AdminShell, websiteTabs } from "@/components/admin/shell";
import { NewButton } from "@/components/admin/new-button";
import { SectionView, type Site } from "@/components/sections";
import { can } from "@/lib/access";
import { longDate, today } from "@/lib/dates";
import { pageText } from "@/lib/search";
import { requireArea } from "@/server/auth";
import { getSite, pageEntries, type PageEntry } from "@/server/pages";

const day = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" });

const views = {
  page: { add: "Add a page" },
  story: { add: "Write a story" },
  project: { add: "Add a project" },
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
      <div className="as-website small-page absolute top-0 left-0 font-serif text-black">
        {visible.map((section, i) => (
          <SectionView key={section.id} section={section} site={site} path={entry.path} first={i === 0} />
        ))}
      </div>
    </div>
  );
}

export default async function ContentAdmin({ searchParams }: { searchParams: Promise<{ show?: string | string[]; add?: string }> }) {
  const { show, add } = await searchParams;
  const user = await requireArea("content");
  const kind = show === "news" ? "story" : show === "projects" ? "project" : "page";
  const view = views[kind];
  const [site, all] = await Promise.all([getSite(), pageEntries()]);
  const entries = all.filter((entry) => entry.kind === kind);
  if (kind !== "page") entries.sort((a, b) => b.page.sections[0].date.localeCompare(a.page.sections[0].date));
  /** Pages under one address belong together. A page on its own goes with the rest. */
  const top = (path: string) => path.split("/")[1];
  const partOf = (path: string) => (entries.filter((entry) => top(entry.path) === top(path)).length > 1 ? (entries.find((entry) => entry.path === `/${top(path)}`)?.name ?? "Other pages") : "Other pages");
  return (
    <AdminShell user={user} own={kind}>
      <PageHead
        title="Website"
        tabs={websiteTabs(`/admin/content${kind === "page" ? "" : `?show=${kind === "story" ? "news" : "projects"}`}`)}
        action={can(user, "content", "edit") && <NewButton key={kind} kind={kind} label={view.add} start={add === "1"} />}
      >
        {can(user, "content", "edit") ? <Saving kind="publish" /> : <p className="text-sm text-slate">You can look at everything here. Ask an owner if you need to edit.</p>}
      </PageHead>
      <ContentList
        key={kind}
        kind={kind}
        today={today()}
        entries={entries.map((entry) => {
          const [lead] = entry.page.sections;
          const about = kind === "page" ? (entry.savedAt ? `Edited ${day.format(entry.savedAt)} by ${entry.savedBy}` : entry.path) : [lead.category, longDate(lead.date)].filter(Boolean).join(", ") || "No date yet";
          return {
            path: entry.path,
            name: entry.name,
            state: entry.state === "live" ? "live" : "waiting",
            about,
            text: pageText(entry.page),
            group: kind === "page" ? partOf(entry.path) : lead.category,
            date: kind === "page" ? "" : lead.date,
            saved: entry.savedAt ? +entry.savedAt : 0,
            thumb: <Thumbnail entry={entry} site={site} />,
          };
        })}
      />
    </AdminShell>
  );
}
