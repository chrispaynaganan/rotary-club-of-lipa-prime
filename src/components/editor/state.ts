"use client";

import { useCallback, useState } from "react";
import type { Content } from "@/content/defaults";
import { blankButton, blankItem, isLead, kinds, type Page, type Section } from "@/content/sections";

/** What the editor changes: one page, plus the menu and footer that every page shares. */
export type Draft = { page: Page; menus: Content["menus"]; contact: Content["contact"] };
/** A section, or one of the shared areas, and the part of it that was clicked. */
export type Chosen = { id: string; at?: string } | null;
export const shared = [
  { id: "header", name: "Main menu" },
  { id: "strip", name: "Contact section" },
  { id: "footer", name: "Footer" },
];

type History = { past: Draft[]; now: Draft; future: Draft[]; tag: string; at: number };

/** Undo and redo. Quick changes to the same thing, such as typing or dragging, count as one step. */
export function useHistory(start: Draft) {
  const [history, setHistory] = useState<History>({ past: [], now: start, future: [], tag: "", at: 0 });
  const change = useCallback((update: (now: Draft) => Draft, tag = "") => {
    const at = Date.now();
    setHistory((old) => {
      const now = update(old.now);
      if (now === old.now) return old;
      const same = tag !== "" && tag === old.tag && at - old.at < 1200;
      return { past: same ? old.past : [...old.past.slice(-99), old.now], now, future: [], tag, at };
    });
  }, []);
  const undo = useCallback(() => setHistory((old) => (old.past.length ? { past: old.past.slice(0, -1), now: old.past.at(-1)!, future: [old.now, ...old.future], tag: "", at: 0 } : old)), []);
  const redo = useCallback(() => setHistory((old) => (old.future.length ? { past: [...old.past, old.now], now: old.future[0], future: old.future.slice(1), tag: "", at: 0 } : old)), []);
  return { draft: history.now, change, undo, redo, canUndo: history.past.length > 0, canRedo: history.future.length > 0 };
}

/** Sets one value inside a section, for example "items.2.title". */
export function setIn<T>(target: T, path: string, value: unknown): T {
  const [key, ...rest] = path.split(".");
  const copy = (Array.isArray(target) ? [...target] : { ...target }) as Record<string, unknown>;
  copy[key] = rest.length ? setIn(copy[key], rest.join("."), value) : value;
  return copy as T;
}

export const getIn = (target: unknown, path: string): unknown => path.split(".").reduce((value, key) => (value as Record<string, unknown> | undefined)?.[key], target);

export function moved<T>(list: T[], from: number, to: number) {
  const next = [...list];
  next.splice(to > from ? to - 1 : to, 0, ...next.splice(from, 1));
  return next;
}

export const newItem = () => structuredClone(blankItem);
export const newButton = () => ({ ...blankButton, label: "New button", href: "/contact" });

/** True for the parts of a section that hold words. */
export const isText = (at = "") => /(^|\.)(title|text|note|label)$/.test(at);

/** The first place a section may go: after the opening of a story or project. */
export const firstSpot = (page: Page) => (page.sections[0] && isLead(page.sections[0]) ? 1 : 0);

const tidy = (text: string) => text.replace(/\s+/g, " ").trim();
/** What a section is called in lists: its own words where it has any, so you can tell two lists apart. */
export const nameOf = (section: Section) =>
  tidy(section.title) ||
  section.items
    .map((item) => tidy(item.title || item.label))
    .filter(Boolean)
    .slice(0, 3)
    .join(", ") ||
  tidy(section.text).slice(0, 60) ||
  kinds[section.type].name;

export const devices = [
  { key: "desktop", name: "Desktop", width: 1440, icon: "desktop" },
  { key: "tablet", name: "Tablet", width: 834, icon: "tablet" },
  { key: "phone", name: "Phone", width: 390, icon: "phone" },
] as const;
export type Device = (typeof devices)[number]["key"] | "all";

const surface = (section: Section) => (["hero", "slideshow", "leadProject"].includes(section.type) && (section.photo.src || section.type === "slideshow") ? "photo" : section.tone);

/** After sections change places, one that sat flush under a matching background may land under a different one. This gives it room. */
export function settle(before: Section[], after: Section[]) {
  const above = (list: Section[], i: number) => list.slice(0, i).findLast((section) => !section.hidden);
  return after.map((section, i) => {
    const now = above(after, i);
    const was = above(
      before,
      before.findIndex((item) => item.id === section.id),
    );
    return now && now.id !== was?.id && section.top < 48 && surface(now) !== surface(section) ? { ...section, top: 108 } : section;
  });
}
