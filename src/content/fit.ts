import { defaults, type Content, type DocKey } from "./defaults";

export type Json = string | number | boolean | Json[] | { [key: string]: Json };

/** A document with every text blank and one sample item per list. It tells the editor and the server what is allowed. */
function shapeOf(value: Json): Json {
  if (Array.isArray(value)) return value.length ? [shapeOf(value[0])] : [];
  if (typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shapeOf(item)]));
  return typeof value === "string" ? "" : typeof value === "number" ? 50 : false;
}

export const shapes = shapeOf(defaults as unknown as Json) as Record<DocKey, Json>;
(shapes.partners as { list: Json }).list = [{ name: "", text: "", href: "" }];

export function emptyOf(shape: Json): Json {
  if (Array.isArray(shape)) return [];
  if (typeof shape === "object") return Object.fromEntries(Object.entries(shape).map(([key, item]) => [key, emptyOf(item)]));
  return shape;
}

const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

export function cleanText(key: string, text: string) {
  const value = text.slice(0, 20000);
  if (key === "slug") return slugify(value);
  if (key === "href") return /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/.test(value.trim()) ? value.trim() : "";
  if (key === "src") return /^\/(photos|media)\/[\w./-]+$/.test(value) ? value : "";
  if (["Facebook", "Instagram", "LinkedIn", "YouTube"].includes(key)) return /^https:\/\//.test(value.trim()) ? value.trim() : "";
  return value;
}

/** Keeps only known fields of the right type, so old or damaged data can't break a page. */
export function fit(shape: Json, value: unknown, fallback: Json, key = ""): Json {
  if (Array.isArray(shape)) return Array.isArray(value) && shape.length ? value.slice(0, 300).map((item) => fit(shape[0], item, emptyOf(shape[0]))) : fallback;
  if (typeof shape === "object") {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return fallback;
    const source = value as Record<string, unknown>;
    const base = fallback as Record<string, Json>;
    return Object.fromEntries(Object.entries(shape).map(([name, item]) => [name, name in source ? fit(item, source[name], base[name], name) : base[name]]));
  }
  if (typeof value !== typeof shape) return fallback;
  if (typeof value === "string") return cleanText(key, value);
  if (typeof value === "number") return Math.min(100, Math.max(0, value || 0));
  return value as Json;
}

export function fitDoc<K extends DocKey>(key: K, value: unknown) {
  const doc = fit(shapes[key], value, defaults[key] as unknown as Json) as unknown as Content[K];
  if (key === "projects" || key === "news" || key === "pages") {
    // Every item needs its own address, made from the title when it was left empty.
    const used = new Set<string>();
    for (const item of (doc as { items: { slug: string; title: string }[] }).items) {
      const base = item.slug || slugify(item.title) || "untitled";
      let slug = base;
      for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
      used.add(slug);
      item.slug = slug;
    }
  }
  return doc;
}
