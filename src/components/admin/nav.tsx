"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "../editor/kit";

export type NavLink = { label: string; href: string; icon: IconName; /** Every address that belongs to it. */ inside: string[] };

/** Five places at most: across the top on a laptop, along the bottom on a phone, where a thumb reaches them. */
export function AdminNav({ links, bottom }: { links: NavLink[]; bottom?: boolean }) {
  const path = usePathname();
  return (
    <nav
      aria-label="Dashboard"
      className={bottom ? "fixed inset-x-0 bottom-0 z-30 flex border-t border-hairline bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden" : "flex gap-0.5 max-md:hidden"}
    >
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={link.inside.includes(path) ? "page" : undefined}
          className={
            bottom
              ? "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs text-slate transition-colors active:bg-black/5 aria-[current]:font-medium aria-[current]:text-azure"
              : "squircle flex min-h-10 items-center rounded-xl px-3.5 text-sm text-black/70 transition-colors hover:bg-black/5 hover:text-black aria-[current]:bg-black/8 aria-[current]:font-medium aria-[current]:text-black"
          }
        >
          {bottom && <Icon name={link.icon} className="size-5" />}
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
