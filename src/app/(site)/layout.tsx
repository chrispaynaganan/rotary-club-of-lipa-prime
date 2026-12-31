import { SiteShell } from "@/components/site-shell";

/** Pages are rebuilt after every save, and at least once an hour. */
export const revalidate = 3600;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
