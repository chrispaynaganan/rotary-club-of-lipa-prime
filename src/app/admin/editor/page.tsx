import { redirect } from "next/navigation";
import { OpenEditor } from "@/components/editor/open";
import { builtIn, fitPage, originalPages, originalProject, originalStory } from "@/content/sections";
import { can } from "@/lib/access";
import { requireArea } from "@/server/auth";
import { getDocs } from "@/server/content";
import { db } from "@/server/db";
import { getSite, pageEntries, workingPage } from "@/server/pages";

const when = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });

export default async function EditPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const { page: asked } = await searchParams;
  const path = typeof asked === "string" ? asked : "/";
  const user = await requireArea("content");
  const working = await workingPage(path);
  if (!working) redirect("/admin/content");
  const [site, pages, docs, versions, sharedRows] = await Promise.all([
    getSite(),
    pageEntries(),
    getDocs(),
    db()`select id, value, saved_at, saved_by from club.page_versions where path = ${path} order by id desc limit 20`,
    db()`select key, version from club.content where key in ('menus', 'contact')`,
  ]);
  const slug = path.split("/").pop();
  const story = working.kind === "story" && docs.news.items.find((item) => item.slug === slug);
  const project = working.kind === "project" && docs.projects.items.find((item) => item.slug === slug);
  const original = working.kind === "page" ? originalPages(docs)[path] : story ? originalStory(story) : project ? originalProject(project) : undefined;
  const sharedVersion = (key: string) => (sharedRows.find((row) => row.key === key)?.version as number | undefined) ?? 0;

  return (
    <main id="main">
      <OpenEditor
        path={path}
        kind={working.kind}
        page={working.page}
        version={working.version}
        isLive={working.isLive}
        hasDraft={working.hasDraft}
        removable={!builtIn(path)}
        canEdit={can(user, "content", "edit")}
        site={site}
        sharedVersions={{ menus: sharedVersion("menus"), contact: sharedVersion("contact") }}
        pages={pages.map(({ path, name, kind, state }) => ({ path, name, kind, state }))}
        history={[
          ...versions.map((row) => ({ id: String(row.id), label: `${when.format(row.saved_at)}, ${row.saved_by}`, page: fitPage(row.value, working.kind) })),
          ...(original ? [{ id: "original", label: "The original page", page: original }] : []),
        ]}
      />
    </main>
  );
}
