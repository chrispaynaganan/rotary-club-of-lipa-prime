"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import type { Content } from "@/content/defaults";
import { buttonClass } from "./ui";

function Logo({ name, onClick }: { name: string; onClick?: () => void }) {
  return (
    <Link href="/" onClick={onClick} aria-label={`${name} home`} className="flex min-h-11 shrink-0 items-center">
      <Image src="/logo.png" alt="" width={947} height={305} preload className="h-8 w-auto" />
    </Link>
  );
}

function IconButton({ label, d, onClick }: { label: string; d: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="-mr-1.5 grid size-11 place-items-center transition-transform active:scale-95">
      <svg aria-hidden viewBox="0 0 24 24" fill="none" className="size-6">
        <path d={d} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    </button>
  );
}

export function Header({ name, menu }: { name: string; menu: Content["menus"]["main"] }) {
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const close = () => drawer.current?.close();
  const current = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined);

  return (
    <header className="pointer-events-none sticky top-0 z-40 mx-auto w-full max-w-378 px-3 pt-3 md:px-10 lg:pt-6 xl:px-15 short:static">
      <div className="glass squircle pointer-events-auto flex h-14 items-center justify-between gap-4 rounded-bar bg-white/80 pr-3 pl-4 shadow-lg shadow-navy/8 backdrop-blur-xl lg:pl-6">
        <Logo name={name} />

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex">
            {menu.map((item) => (
              <li key={item.href} className="group">
                <Link
                  href={item.href}
                  aria-current={current(item.href)}
                  className="flex h-11 items-center font-sans text-xs whitespace-nowrap text-slate transition-colors hover:text-black aria-[current=page]:font-medium aria-[current=page]:text-black xl:text-sm"
                >
                  <span className="border-l border-black/10 px-3 py-1 group-first:border-l-0 xl:px-4.5">{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/member-login" className="squircle hidden h-9 items-center rounded-xl bg-gold px-4 font-sans text-xs whitespace-nowrap transition duration-150 ease-out-strong hover:bg-gold-deep active:scale-97 lg:flex">
            Member Login
          </Link>
          <Link href="/events#visit" className="squircle hidden h-9 items-center rounded-xl border border-black px-4 font-sans text-xs whitespace-nowrap transition duration-150 ease-out-strong hover:bg-black/6 active:scale-97 md:max-lg:flex xl:flex">
            Visit a Meeting
          </Link>
          <div className="lg:hidden">
            <IconButton label="Open menu" d="M3 6.5h18M3 12h18M3 17.5h18" onClick={() => drawer.current?.showModal()} />
          </div>
        </div>
      </div>

      <dialog
        ref={drawer}
        aria-label="Menu"
        onClick={(e) => e.target === e.currentTarget && close()}
        className="drawer pointer-events-auto fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none overscroll-contain bg-page md:w-104"
      >
        <div className="flex min-h-full flex-col px-7 pt-6 pb-7">
          <div className="flex h-14 items-center justify-between pr-3">
            <Logo name={name} onClick={close} />
            <IconButton label="Close menu" d="m5.5 5.5 13 13m0-13-13 13" onClick={close} />
          </div>
          <nav aria-label="Main menu" className="mt-4">
            <ul>
              {menu.map((item) => (
                <li key={item.href} className="border-t border-hairline">
                  <Link href={item.href} onClick={close} aria-current={current(item.href)} className="flex min-h-14 items-center font-sans text-xl font-medium tracking-tight aria-[current=page]:text-gold-ink">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-auto grid gap-3 pt-8">
            <Link href="/events#visit" onClick={close} className={buttonClass()}>
              Visit a Meeting
            </Link>
            <Link href="/member-login" onClick={close} className={buttonClass("line")}>
              Member Login
            </Link>
          </div>
        </div>
      </dialog>
    </header>
  );
}
