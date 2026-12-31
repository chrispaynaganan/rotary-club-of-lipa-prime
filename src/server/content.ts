import "server-only";
import { cache } from "react";
import { defaults, type Content, type DocKey } from "@/content/defaults";
import { fitDoc } from "@/content/fit";
import { db, hasDatabase, isMissingTable } from "./db";

/** Everything on the site: saved versions where they exist, the starting content elsewhere. */
export const getContent = cache(async (): Promise<Content> => {
  if (!hasDatabase) return defaults;
  let rows: { key: string; value: unknown }[] = [];
  try {
    rows = await db()`select key, value from club.content`;
  } catch (error) {
    // While running, let the page fail so visitors keep seeing the last good copy.
    if (!isMissingTable(error)) throw error;
  }
  const saved = rows.filter((row) => row.key in defaults).map((row) => [row.key, fitDoc(row.key as DocKey, row.value)]);
  return { ...defaults, ...Object.fromEntries(saved) };
});
