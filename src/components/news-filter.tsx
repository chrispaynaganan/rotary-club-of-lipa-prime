"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

/** Shows one category at a time, for links like /news?show=Announcement. */
export function NewsFilter({ path, groups }: { path: string; groups: { name: string; list: ReactNode }[] }) {
  const show = useSearchParams().get("show") ?? "";
  const current = groups.find((group) => group.name === show) ?? groups[0];
  return (
    <>
      <nav aria-label="News categories" className="mb-8 flex flex-wrap gap-2.5">
        {groups.map((group) => (
          <Link
            key={group.name}
            href={group.name ? `${path}?show=${encodeURIComponent(group.name)}` : path}
            scroll={false}
            aria-current={group === current ? "true" : undefined}
            className="squircle flex min-h-11 items-center rounded-xl border border-black/25 px-4 font-sans text-sm transition-colors hover:border-black aria-[current]:border-black aria-[current]:bg-black aria-[current]:text-white"
          >
            {group.name || "All news"}
          </Link>
        ))}
      </nav>
      {current.list}
    </>
  );
}
