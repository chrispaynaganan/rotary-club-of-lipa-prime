import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "../editor/kit";

export type Tab = { name: string; href: string; current: boolean };

/** The one sentence about saving. Every screen says it in the same place, in the same words. */
export function Saving({ kind, busy, children }: { kind: "live" | "publish"; busy?: boolean; children?: ReactNode }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-sm text-slate">
      <span aria-live="polite" className="flex items-start gap-2">
        <Icon name={kind === "live" ? "check" : "history"} className={`mt-0.5 size-4 ${kind === "live" ? "text-azure" : ""}`} />
        {busy ? (
          "Saving"
        ) : kind === "live" ? (
          <span>
            <span className="font-medium text-black">Live now.</span> What you change here shows on the website right away.
          </span>
        ) : (
          <span>
            <span className="font-medium text-black">Waits for you.</span> Visitors see your changes after you press Publish.
          </span>
        )}
      </span>
      {children}
    </p>
  );
}

/** The top of every screen: its name, its tabs, and the main button, always in the top right corner. */
export function PageHead({ title, tabs, action, children }: { title: ReactNode; tabs?: Tab[]; action?: ReactNode; children?: ReactNode }) {
  const current = tabs?.find((tab) => tab.current);
  return (
    <div className="mb-5">
      <div className="flex min-h-11 flex-wrap items-center gap-x-5 gap-y-3">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          {title}
          {current && <span className="sr-only">: {current.name}</span>}
        </h1>
        {tabs && tabs.length > 1 && (
          <nav aria-label={`${title} screens`} className="squircle flex max-w-full gap-0.5 overflow-x-auto rounded-xl bg-black/6 p-1 max-md:order-last max-md:w-full">
            {tabs.map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={tab.current ? "page" : undefined}
                className="squircle grid min-h-9 shrink-0 place-items-center rounded-lg px-3.5 text-sm whitespace-nowrap text-black/70 transition-colors hover:text-black aria-[current]:bg-lift aria-[current]:font-medium aria-[current]:text-black aria-[current]:shadow-sm max-md:flex-1"
              >
                {tab.name}
              </Link>
            ))}
          </nav>
        )}
        {action && <div className="ml-auto flex gap-2">{action}</div>}
      </div>
      {children && <div className="mt-2.5 min-h-5">{children}</div>}
    </div>
  );
}
