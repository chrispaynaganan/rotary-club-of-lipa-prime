"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "../editor/kit";
import { Floating } from "./pick";

/** A button that opens a short list of places to go. */
export function Menu({ label, look, items, children }: { label: ReactNode; look: string; items: { name: string; href: string; icon?: IconName }[]; children?: ReactNode }) {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button ref={button} type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} className={look}>
        {label}
      </button>
      {open && (
        <Floating anchor={button} role="menu" onClose={() => setOpen(false)}>
          <div
            onClick={(event) => (event.target as Element).closest("a") && setOpen(false)}
            onKeyDown={(event) => {
              const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
              if (!move) return;
              event.preventDefault();
              const list = [...event.currentTarget.querySelectorAll<HTMLElement>("[role=menuitem]")];
              list.at((list.indexOf(document.activeElement as HTMLElement) + move) % list.length)?.focus();
            }}
          >
            {items.map((item, i) => (
              <Link
                key={item.href}
                href={item.href}
                role="menuitem"
                data-first={i ? undefined : ""}
                className="squircle flex min-h-11 items-center gap-3 rounded-xl px-3 pr-6 whitespace-nowrap transition-colors hover:bg-black/5"
              >
                {item.icon && <Icon name={item.icon} className="size-4.5 text-slate" />}
                {item.name}
              </Link>
            ))}
            {children}
          </div>
        </Floating>
      )}
    </>
  );
}
