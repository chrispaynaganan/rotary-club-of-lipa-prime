"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "../editor/kit";

export type NavGroup = { name: string; links: { label: string; href: string; icon: IconName; /** Other screens that belong to the same link. */ also?: string[] }[] };

const row =
  "squircle flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm whitespace-nowrap text-black/70 transition-colors hover:bg-black/5 hover:text-black aria-[current]:bg-black/8 aria-[current]:font-medium aria-[current]:text-black lg:min-h-9";

/** The sidebar. Typing in the search box lists matching pages and settings instead. */
export function AdminNav({ groups, find }: { groups: NavGroup[]; find: { label: string; href: string; about: string }[] }) {
  const path = usePathname();
  const show = useSearchParams().get("show");
  const router = useRouter();
  const box = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const words = search.trim().toLowerCase();
  const found = words ? find.filter((item) => `${item.label} ${item.about}`.toLowerCase().includes(words)).slice(0, 12) : [];

  useEffect(() => {
    const open = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || (event.target as Element).closest("input, textarea, select")) return;
      event.preventDefault();
      box.current?.focus();
    };
    addEventListener("keydown", open);
    return () => removeEventListener("keydown", open);
  }, []);

  function isCurrent(href: string, also: string[] = []) {
    if (also.includes(path)) return true;
    const [page, query] = href.split("?");
    if (page !== "/admin/content") return page === "/admin" ? path === page : path.startsWith(page);
    return path === page && (query ? query === `show=${show}` : !show);
  }

  return (
    <>
      <label className="squircle group flex min-h-10 items-center gap-2.5 rounded-xl bg-black/6 px-3 text-sm focus-within:bg-white focus-within:outline-2 focus-within:outline-azure">
        <Icon name="search" className="size-4 text-slate" />
        <input
          ref={box}
          type="search"
          aria-label="Jump to a page or setting"
          placeholder="Jump to a page"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && found[0]) router.push(found[0].href);
            if (event.key === "Escape") setSearch("");
          }}
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate"
        />
        <kbd aria-hidden className="grid size-6 place-items-center rounded-md bg-black/7 font-sans text-xs text-slate group-focus-within:hidden max-lg:hidden">
          /
        </kbd>
      </label>
      {words ? (
        <ul aria-label="Search results" className="mt-3 grid gap-0.5">
          {found.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="squircle block rounded-xl px-3 py-2 text-sm hover:bg-black/5">
                <span className="block truncate">{item.label}</span>
                <span className="block truncate text-xs text-slate">{item.about}</span>
              </Link>
            </li>
          ))}
          {found.length === 0 && <li className="px-3 py-2 text-sm text-slate">Nothing matches that.</li>}
        </ul>
      ) : (
        <nav aria-label="Admin" className="relative max-lg:-mx-3 max-lg:mt-2 max-lg:flex max-lg:gap-1 max-lg:overflow-x-auto max-lg:px-3 max-lg:pb-1">
          {groups.map((group) => (
            <div key={group.name} className="lg:mt-5">
              <h2 className="px-3 pb-1.5 text-xs font-medium text-slate max-lg:sr-only">{group.name}</h2>
              <ul className="flex gap-1 lg:grid lg:gap-0.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} aria-current={isCurrent(link.href, link.also) ? "page" : undefined} className={row}>
                      <Icon name={link.icon} className="size-4.5" />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      )}
    </>
  );
}
