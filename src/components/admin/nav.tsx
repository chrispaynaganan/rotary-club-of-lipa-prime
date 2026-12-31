"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav({ links }: { links: { label: string; href: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="overflow-x-auto px-3 py-3 lg:mt-8 lg:px-3 lg:py-0">
      <ul className="flex gap-1 lg:grid">
        {links.map((link) => {
          const current = link.href === "/admin" ? path === "/admin" : path.startsWith(link.href);
          return (
            <li key={link.href}>
              <Link href={link.href} aria-current={current ? "page" : undefined} className="squircle flex min-h-11 items-center rounded-xl px-3 font-sans text-sm whitespace-nowrap text-white/80 transition-colors hover:bg-white/10 hover:text-white aria-[current]:bg-white aria-[current]:font-medium aria-[current]:text-black">
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
