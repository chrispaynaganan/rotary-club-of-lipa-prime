import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { can, type User } from "@/lib/access";
import { signOut } from "@/server/actions";
import { Icon } from "../editor/kit";
import type { Tab } from "./head";
import { Menu } from "./menu";
import { AdminNav, type NavLink } from "./nav";
import { SearchArea, SearchField, SearchProvider } from "./search-area";
import { ToastProvider } from "./toast";

/** A white panel for one topic. */
export function Panel({ title, text, action, children, className = "" }: { title?: string; text?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`squircle min-w-0 rounded-2xl bg-white p-5 shadow-sm shadow-navy/5 md:p-6 ${className}`}>
      {title && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight">{title}</h2>
            {text && <p className="mt-1 max-w-prose text-sm text-slate">{text}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const tabs = (list: { name: string; href: string; show?: boolean }[], current: string): Tab[] => list.filter((item) => item.show !== false).map(({ name, href }) => ({ name, href, current: href === current }));
const doc = (key: string) => `/admin/content/${key}`;

export const websiteTabs = (current: string) =>
  tabs(
    [
      { name: "Pages", href: "/admin/content" },
      { name: "News", href: "/admin/content?show=news" },
      { name: "Projects", href: "/admin/content?show=projects" },
    ],
    current,
  );
export const clubTabs = (user: User, current: string) =>
  tabs(
    [
      { name: "Officers", href: doc("officers"), show: can(user, "content") },
      { name: "Partners", href: doc("partners"), show: can(user, "content") },
      { name: "Accounts", href: "/admin/people", show: user.owner },
    ],
    current,
  );
export const settingsTabs = (user: User, current: string) =>
  tabs(
    [
      { name: "Club details", href: doc("settings") },
      { name: "Menus", href: doc("menus") },
      { name: "Contact section", href: doc("contact") },
      { name: "Monthly focus", href: doc("events") },
      { name: "What changed", href: "/admin/history", show: user.owner },
    ],
    current,
  );

/** The frame around every admin screen except the page editor, which fills the window. `own` is what the screen searches itself. */
export function AdminShell({ user, own = "", place = "", children }: { user: User; own?: string; /** Starts a fresh search when it changes. */ place?: string; children: ReactNode }) {
  const content = can(user, "content");
  const links: (NavLink & { show: boolean })[] = [
    { label: "Home", href: "/admin", icon: "sections", inside: ["/admin"], show: true },
    { label: "Calendar", href: "/admin/calendar", icon: "calendar", inside: ["/admin/calendar"], show: can(user, "calendar") },
    { label: "Website", href: "/admin/content", icon: "pages", inside: ["/admin/content"], show: content },
    { label: "Club", href: content ? doc("officers") : "/admin/people", icon: "people", inside: [doc("officers"), doc("partners"), "/admin/people"], show: content || user.owner },
    { label: "Visitors", href: "/admin/insights", icon: "chart", inside: ["/admin/insights"], show: can(user, "insights") },
  ];
  const nav = links.filter((link) => link.show).map(({ label, href, icon, inside }) => ({ label, href, icon, inside }));
  const types = [...(content ? ["page", "story", "project"] : []), ...(can(user, "calendar") ? ["event"] : []), ...(user.owner ? ["person", "change"] : [])];

  return (
    <div className="editor-ui min-h-dvh bg-desk font-sans text-black">
      <Suspense>
        <SearchProvider key={`${own}${place}`} own={own} types={types}>
          <header className="sticky top-0 z-20 bg-desk/92 backdrop-blur-xl max-md:static">
            <div className="mx-auto flex max-w-368 flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 md:px-8">
              <Link href="/admin" aria-label="Home" className="shrink-0">
                <Image src="/logo.png" alt="" width={947} height={305} className="h-8 w-auto dark:hidden" />
                <Image src="/logo-reversed.png" alt="" width={811} height={169} className="hidden h-8 w-auto dark:block" />
              </Link>
              <AdminNav links={nav} />
              <div className="order-last flex w-full md:order-none md:ml-auto md:max-w-88">
                <SearchField />
              </div>
              <div className="max-md:ml-auto">
                <Menu
                  look="squircle flex min-h-10 items-center gap-1.5 rounded-xl pr-2.5 pl-3.5 text-sm font-medium transition-colors hover:bg-black/6 aria-expanded:bg-black/8"
                  label={
                    <>
                      {user.name.split(" ")[0]}
                      <Icon name="down" className="size-4 text-slate" />
                    </>
                  }
                  items={[
                    ...(content ? [{ name: "Settings", href: doc("settings"), icon: "settings" as const }] : []),
                    { name: "My details", href: "/members", icon: "club" as const },
                    { name: "See the website", href: "/", icon: "eye" as const },
                  ]}
                >
                  <form action={signOut} className="mt-1.5 border-t border-hairline pt-1.5">
                    <button type="submit" role="menuitem" className="squircle flex min-h-11 w-full items-center gap-3 rounded-xl px-3 transition-colors hover:bg-black/5">
                      <Icon name="back" className="size-4.5 text-slate" />
                      Sign out
                    </button>
                  </form>
                </Menu>
              </div>
            </div>
          </header>
          <main id="main" className="mx-auto max-w-368 px-4 pt-4 pb-28 md:px-8 md:pt-5 md:pb-10">
            <ToastProvider>
              <SearchArea>{children}</SearchArea>
            </ToastProvider>
          </main>
        </SearchProvider>
      </Suspense>
      <AdminNav links={nav} bottom />
    </div>
  );
}
