import type { Metadata } from "next";
import { NewsList } from "@/components/blocks";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, wrap } from "@/components/ui";

export const metadata: Metadata = { title: "News" };

export default function News() {
  return (
    <>
      <PageHero title="News from the club" intro="Stories, announcements, and service updates from our members.">
        <ButtonLink variant="line" href="/contact?about=other">
          Share a story with us
        </ButtonLink>
      </PageHero>
      <div className={`${wrap} pb-18 lg:pb-27`}>
        <h2 className="sr-only">Latest updates</h2>
        <NewsList />
      </div>
    </>
  );
}
