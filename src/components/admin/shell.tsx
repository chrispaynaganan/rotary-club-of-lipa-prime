import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { can, type User } from "@/lib/access";
import { signOut } from "@/server/actions";
import { AdminNav } from "./nav";

/** The frame around every admin screen. */
export function AdminShell({ user, title, intro, actions, children }: { user: User; title: string; intro?: string; actions?: ReactNode; children: ReactNode }) {
  const links = [
    { label: "Overview", href: "/admin", show: true },
    { label: "Website content", href: "/admin/content", show: can(user, "content") },
    { label: "Calendar", href: "/admin/calendar", show: can(user, "calendar") },
    { label: "Insights", href: "/admin/insights", show: can(user, "insights") },
    { label: "People", href: "/admin/people", show: user.owner },
  ].filter((link) => link.show);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <header className="on-dark bg-navy text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="flex items-center justify-between gap-4 px-5 pt-5 lg:block lg:px-6 lg:pt-7">
          <Link href="/" className="inline-block">
            <Image src="/logo-reversed.png" alt="Go to the website" width={811} height={169} className="h-8 w-auto" />
          </Link>
          <Link href="/members" className="flex min-h-11 items-center text-sm text-white/75 hover:text-white lg:mt-3">
            {user.name}
            <span className="sr-only">, my details and sign out</span>
          </Link>
        </div>
        <AdminNav links={links.map(({ label, href }) => ({ label, href }))} />
        <div className="hidden gap-1 px-6 pb-7 text-sm lg:mt-auto lg:grid">
          <Link href="/members" className="py-1.5 text-white/75 hover:text-white">
            My details
          </Link>
          <form action={signOut}>
            <button type="submit" className="py-1.5 text-white/75 hover:text-white">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main id="main" className="min-w-0 px-5 py-8 md:px-10 lg:py-10">
        <div className="mx-auto max-w-300">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-sans text-section font-semibold">{title}</h1>
              {intro && <p className="mt-2 max-w-prose leading-normal text-slate">{intro}</p>}
            </div>
            {actions}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
