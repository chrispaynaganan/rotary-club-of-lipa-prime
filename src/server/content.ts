import "server-only";
import { cache } from "react";
import { defaults, type Content, type DocKey } from "@/content/defaults";
import { fitDoc } from "@/content/fit";
import { fitPage, originalPages, originalProject, originalStory, projectOf, storyOf, type Page, type PageKind } from "@/content/sections";
import { db, hasDatabase, isMissingTable } from "./db";

type Saved = { path: string; kind: PageKind; live: unknown; removed: boolean };

/** Runs a query that may come before the tables exist. Other failures stop the page, so visitors keep seeing the last good copy. */
async function rowsOf<T>(query: () => PromiseLike<T[]>): Promise<T[]> {
  if (!hasDatabase) return [];
  try {
    return await query();
  } catch (error) {
    if (!isMissingTable(error)) throw error;
    return [];
  }
}

const savedPages = cache(() => rowsOf(() => db()<Saved[]>`select path, kind, live, removed from club.pages where live is not null or removed`));

/** Lists and settings as saved, before published pages are added. */
const getDocs = cache(async (): Promise<Content> => {
  const rows = await rowsOf(() => db()<{ key: string; value: unknown }[]>`select key, value from club.content`);
  const saved = rows.filter((row) => row.key in defaults).map((row) => [row.key, fitDoc(row.key as DocKey, row.value)]);
  return { ...defaults, ...Object.fromEntries(saved) };
});

const byDate = (a: { date: string }, b: { date: string }) => b.date.localeCompare(a.date);

/** Everything lists and settings need. Stories and projects come from their own pages once those are published. */
export const getContent = cache(async (): Promise<Content> => {
  const [docs, rows] = await Promise.all([getDocs(), savedPages()]);
  function merge<T extends { slug: string; date: string }>(items: T[], folder: string, kind: PageKind, read: (path: string, page: Page) => T) {
    const own = rows.filter((row) => row.kind === kind);
    const replaced = new Set(own.map((row) => row.path));
    return [...own.filter((row) => !row.removed).map((row) => read(row.path, fitPage(row.live, kind))), ...items.filter((item) => !replaced.has(`${folder}/${item.slug}`))].sort(byDate);
  }
  return {
    ...docs,
    news: { ...docs.news, items: merge(docs.news.items, "/news", "story", storyOf) },
    projects: { items: merge(docs.projects.items, "/service", "project", projectOf) },
  };
});

export type LivePage = { path: string; kind: PageKind; page: Page };

/** Every page people can visit, in menu order, with stories and projects last. */
export const livePages = cache(async (): Promise<LivePage[]> => {
  const [docs, rows] = await Promise.all([getDocs(), savedPages()]);
  const all = new Map<string, LivePage>();
  for (const [path, page] of Object.entries(originalPages(docs))) all.set(path, { path, kind: "page", page });
  for (const item of docs.projects.items) all.set(`/service/${item.slug}`, { path: `/service/${item.slug}`, kind: "project", page: originalProject(item) });
  for (const item of docs.news.items) all.set(`/news/${item.slug}`, { path: `/news/${item.slug}`, kind: "story", page: originalStory(item) });
  for (const row of rows) {
    if (row.removed) all.delete(row.path);
    else all.set(row.path, { path: row.path, kind: row.kind, page: fitPage(row.live, row.kind) });
  }
  return [...all.values()];
});

export const livePage = async (path: string) => (await livePages()).find((item) => item.path === path);

export { getDocs };
