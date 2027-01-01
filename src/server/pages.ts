import "server-only";
import { fitPage, nameOfPage, type Page, type PageKind } from "@/content/sections";
import type { Site } from "@/components/sections";
import { calendarInfo } from "./calendar-info";
import { getContent, livePage, livePages } from "./content";
import { db } from "./db";

export type PageState = "live" | "changed" | "draft";
export type PageEntry = { path: string; kind: PageKind; name: string; state: PageState; page: Page; savedAt: Date | null; savedBy: string };

type Row = { path: string; kind: PageKind; live: unknown; draft: unknown; version: number; removed: boolean; saved_at: Date; saved_by: string };

export async function getSite(): Promise<Site> {
  const [content, calendar] = await Promise.all([getContent(), calendarInfo()]);
  return { ...content, calendar };
}

/** Pages for the dashboard and the editor, including ones that aren't published yet. Shows the newest version of each. */
export async function pageEntries(): Promise<PageEntry[]> {
  const [live, rows] = await Promise.all([livePages(), db()<Row[]>`select path, kind, live, draft, removed, saved_at, saved_by from club.pages where not removed order by saved_at desc`]);
  const saved = new Map(rows.map((row) => [row.path, row]));
  const known = new Set(live.map((item) => item.path));
  const drafts = rows.filter((row) => !known.has(row.path)).map((row) => ({ path: row.path, kind: row.kind, page: fitPage(row.draft, row.kind) }));
  return [...drafts, ...live].map(({ path, kind, page: current }) => {
    const row = saved.get(path);
    const page = row?.draft ? fitPage(row.draft, kind) : current;
    return { path, kind, page, name: nameOfPage(path, page), state: !known.has(path) ? "draft" : row?.draft ? "changed" : "live", savedAt: row?.saved_at ?? null, savedBy: row?.saved_by ?? "" };
  });
}

/** The newest version of one page, for editing or previewing. */
export async function workingPage(path: string) {
  const [[row], live] = await Promise.all([db()<Row[]>`select path, kind, live, draft, version, removed from club.pages where path = ${path}`, livePage(path)]);
  if (row && !row.removed) return { path, kind: row.kind, page: fitPage(row.draft ?? row.live, row.kind), version: row.version, isLive: Boolean(live), hasDraft: row.draft !== null };
  // A removed page keeps its row, so its next version has to follow from there.
  if (live) return { path, kind: live.kind, page: live.page, version: row?.version ?? 0, isLive: true, hasDraft: false };
  return null;
}
