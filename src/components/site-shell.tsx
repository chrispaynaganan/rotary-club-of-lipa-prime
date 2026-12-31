import type { ReactNode } from "react";
import { getContent } from "@/server/content";
import { ContactStrip } from "./contact-strip";
import { Footer } from "./footer";
import { Header } from "./header";
import { VisitCounter } from "./visit-counter";

export async function SiteShell({ children }: { children: ReactNode }) {
  const { settings, menus } = await getContent();
  return (
    <>
      <Header name={settings.name} menu={menus.main} />
      <main id="main">{children}</main>
      <ContactStrip />
      <Footer />
      <VisitCounter />
    </>
  );
}
