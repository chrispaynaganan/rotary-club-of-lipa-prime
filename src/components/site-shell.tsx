import type { ReactNode } from "react";
import { getContent } from "@/server/content";
import { ContactStrip } from "./contact-strip";
import { Footer } from "./footer";
import { Header } from "./header";
import { VisitCounter } from "./visit-counter";

export async function SiteShell({ children, count = true }: { children: ReactNode; /** Previews aren't counted as visits. */ count?: boolean }) {
  const { settings, menus, contact } = await getContent();
  return (
    <>
      <Header name={settings.name} menu={menus.main} />
      <main id="main">{children}</main>
      <ContactStrip contact={contact} settings={settings} />
      <Footer settings={settings} menus={menus} />
      {count && <VisitCounter />}
    </>
  );
}
