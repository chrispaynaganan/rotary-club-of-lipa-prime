import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { docs } from "@/content/defaults";
import { can, type User } from "@/lib/access";
import { signOut } from "@/server/actions";
import { pageEntries } from "@/server/pages";
import { AdminNav, type NavGroup } from "./nav";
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

const top = "squircle flex min-h-10 items-center rounded-xl px-3 text-sm transition-colors hover:bg-black/6";

/** The frame around every admin screen except the page editor, which fills the window. */
export async function AdminShell({ user, title, intro, actions, children }: { user: User; title: string; intro?: string; actions?: ReactNode; children: ReactNode }) {
  const content = can(user, "content");
  const form = (key: string) => `/admin/content/${key}`;
  const calendar = can(user, "calendar");
  const all: (NavGroup & { show: boolean })[] = [
    {
      name: "Website",
      show: true,
      links: [
        { label: "Home", href: "/admin", icon: "sections" },
        ...(calendar ? ([{ label: "Calendar", href: "/admin/calendar", icon: "calendar" }] as const) : []),
        ...(content
          ? ([
              { label: "News", href: "/admin/content?show=news", icon: "text" },
              { label: "Projects", href: "/admin/content?show=projects", icon: "photo" },
              { label: "Pages", href: "/admin/content", icon: "pages" },
            ] as const)
          : []),
      ],
    },
    {
      name: "Club",
      show: true,
      links: [
        ...(content
          ? ([
              { label: "Officers", href: form("officers"), icon: "club" },
              { label: "Partners", href: form("partners"), icon: "link" },
            ] as const)
          : []),
        ...(user.owner ? ([{ label: "People", href: "/admin/people", icon: "people" }] as const) : []),
        ...(can(user, "insights") ? ([{ label: "Visitors", href: "/admin/insights", icon: "chart" }] as const) : []),
        ...(content ? [{ label: "Settings", href: form("settings"), icon: "settings" as const, also: [form("menus"), form("contact"), form("events")] }] : []),
      ],
    },
  ];
  const groups = all.filter((group) => group.show && group.links.length > 0).map(({ name, links }) => ({ name, links }));
  const pages = content ? await pageEntries() : [];
  const find = [
    ...groups.flatMap((group) => group.links.map((link) => ({ label: link.label, href: link.href, about: docs.find((doc) => form(doc.key) === link.href)?.about ?? group.name }))),
    ...(content ? docs.filter((doc) => ["menus", "contact", "events"].includes(doc.key)).map((doc) => ({ label: doc.name, href: form(doc.key), about: doc.about })) : []),
    ...pages.map((page) => ({ label: page.name, href: `/admin/editor?page=${encodeURIComponent(page.path)}`, about: { page: "Page", story: "News story", project: "Project" }[page.kind] })),
  ];

  return (
    <div className="editor-ui relative min-h-dvh font-sans lg:px-8 lg:pt-8">
      <Image src="/backdrop.svg" alt="" fill unoptimized preload className="fixed! -z-10 object-cover" />
      <div className="squircle min-h-dvh bg-desk/88 px-3 pb-3 backdrop-blur-xl lg:min-h-[calc(100dvh-2rem)] lg:rounded-t-3xl">
        <header className="flex h-16 items-center justify-between gap-3 px-2">
          <Link href="/admin" aria-label="Home" className="shrink-0">
            <Image src="/logo.png" alt="" width={947} height={305} className="h-8 w-auto" />
          </Link>
          <div className="flex items-center gap-1">
            <Link href="/" className={`${top} max-sm:hidden`}>
              View the website
            </Link>
            <Link href="/members" className={top}>
              {user.name.split(" ")[0]}
              <span className="sr-only">, my details</span>
            </Link>
            <form action={signOut}>
              <button type="submit" className={top}>
                Sign out
              </button>
            </form>
          </div>
        </header>
        <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[15.5rem_minmax(0,1fr)]">
          <div className="squircle rounded-2xl bg-white/55 p-3 lg:sticky lg:top-3 lg:max-h-[calc(100dvh-1.5rem)] lg:overflow-y-auto lg:pb-5">
            <Suspense>
              <AdminNav groups={groups} find={find} />
            </Suspense>
          </div>
          <main id="main" className="squircle min-w-0 rounded-2xl bg-white/55 px-4 py-6 md:px-7 lg:min-h-[calc(100dvh-6.75rem)] lg:pt-8 lg:pb-10">
            <div className="mx-auto max-w-280">
              <div className="mb-5">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                  <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
                  {actions}
                </div>
                {intro && <p className="mt-1.5 max-w-prose text-slate">{intro}</p>}
              </div>
              <ToastProvider>{children}</ToastProvider>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
