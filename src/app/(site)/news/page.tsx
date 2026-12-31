import type { Metadata } from "next";
import { Suspense } from "react";
import { newestFirst, NewsList } from "@/components/blocks";
import { NewsFilter } from "@/components/news-filter";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, wrap } from "@/components/ui";
import { getContent } from "@/server/content";

export const metadata: Metadata = { title: "News" };

export default async function News() {
  const { news } = await getContent();
  const items = newestFirst(news.items);
  const names = ["", ...new Set(items.map((item) => item.category).filter(Boolean))];
  return (
    <>
      <PageHero title={news.title} intro={news.intro}>
        <ButtonLink variant="line" href="/contact?about=other">
          Share a story with us
        </ButtonLink>
      </PageHero>
      <div className={`${wrap} pb-18 lg:pb-27`}>
        <h2 className="sr-only">Latest updates</h2>
        <Suspense fallback={<NewsList items={items} />}>
          <NewsFilter groups={names.map((name) => ({ name, list: <NewsList items={items.filter((item) => !name || item.category === name)} /> }))} />
        </Suspense>
      </div>
    </>
  );
}
