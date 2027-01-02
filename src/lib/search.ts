import type { Page } from "@/content/sections";

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘]/g, "'")
    .toLowerCase();
export const wordsOf = (text: string) => plain(text).split(/\s+/).filter(Boolean);

/** True when every word typed is somewhere in the text, in any order. Accents and capitals don't matter. */
export function matches(text: string, search: string) {
  const inside = plain(text);
  return wordsOf(search).every((word) => inside.includes(word));
}

/** Cuts a text into plain and matching pieces, so the matches can be marked. */
export function pieces(text: string, search: string): { text: string; hit: boolean }[] {
  const words = wordsOf(search).sort((a, b) => b.length - a.length);
  const letters = [...text];
  // One plain letter for each written one keeps the positions equal.
  const inside = letters.map((letter) => plain(letter).charAt(0) || " ").join("");
  const hit = letters.map(() => false);
  for (const word of words) for (let at = inside.indexOf(word); at !== -1; at = inside.indexOf(word, at + word.length)) hit.fill(true, at, at + word.length);
  const list: { text: string; hit: boolean }[] = [];
  letters.forEach((letter, i) => {
    const last = list.at(-1);
    if (last && last.hit === hit[i]) last.text += letter;
    else list.push({ text: letter, hit: hit[i] });
  });
  return list;
}

/** The part of a long text around the first match, or "" when nothing in it matches. */
export function snippet(text: string, search: string) {
  const inside = plain(text);
  const at = Math.min(...wordsOf(search).map((word) => (inside.includes(word) ? inside.indexOf(word) : Infinity)));
  if (!Number.isFinite(at)) return "";
  const from = at < 30 ? 0 : text.indexOf(" ", at - 30) + 1;
  const cut = text.slice(from, from + 110);
  return `${from ? "…" : ""}${from + 110 < text.length ? `${cut.slice(0, cut.lastIndexOf(" "))}…` : cut}`;
}

const readable = new Set(["title", "text", "note", "label", "category", "place", "caption", "description"]);

/** Everything a visitor can read on a page, as one text. */
export function pageText(page: Page) {
  const found: string[] = [];
  const walk = (value: unknown, key = "") => {
    if (typeof value === "string") {
      if (value && readable.has(key) && !found.includes(value)) found.push(value.replace(/\s+/g, " "));
    } else if (Array.isArray(value)) value.forEach((item) => walk(item, key));
    else if (value && typeof value === "object") for (const [name, item] of Object.entries(value)) walk(item, name);
  };
  walk(page.sections.filter((section) => !section.hidden));
  walk(page.description, "description");
  return found.join(". ").replace(/([.!?])\. /g, "$1 ");
}
