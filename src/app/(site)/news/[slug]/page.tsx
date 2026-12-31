import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { newestFirst, NewsList } from "@/components/blocks";
import { ButtonLink, Paragraphs, Section, SectionTitle, wrap } from "@/components/ui";
import { longDate } from "@/lib/dates";
import { getContent } from "@/server/content";

type Props = { params: Promise<{ slug: string }> };

const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return (await getContent()).news.items.find((item) => item.slug === slug);
};

export async function generateStaticParams() {
  return (await getContent()).news.items.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const story = await find(params);
  return { title: story?.title, description: story?.body.slice(0, 160) };
}

export default async function StoryPage({ params }: Props) {
  const story = await find(params);
  if (!story) notFound();
  const more = newestFirst((await getContent()).news.items.filter((item) => item.slug !== story.slug)).slice(0, 3);
  return (
    <>
      <article className={`${wrap} pt-18 pb-18 lg:pt-28 lg:pb-24`}>
        <h1 className="max-w-220 font-sans text-title font-semibold">{story.title}</h1>
        <p className="mt-6 text-slate">{[story.category, longDate(story.date)].filter(Boolean).join(", ")}</p>
        {story.photo.src && (
          <div className="relative mt-10 aspect-4/3 md:aspect-2/1">
            <Image src={story.photo.src} alt={story.photo.alt} fill preload sizes="(min-width: 94.5rem) 1392px, 100vw" style={{ objectPosition: `50% ${story.photo.focus}%` }} className="object-cover" />
          </div>
        )}
        <div className="mt-10 max-w-prose">
          <Paragraphs text={story.body} />
        </div>
      </article>
      {more.length > 0 && (
        <Section flush>
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <SectionTitle>More from the club</SectionTitle>
            <ButtonLink variant="line" href="/news">
              View all news
            </ButtonLink>
          </div>
          <NewsList items={more} />
        </Section>
      )}
    </>
  );
}
