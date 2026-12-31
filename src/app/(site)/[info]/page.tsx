import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MembershipCard } from "@/components/blocks";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, Paragraphs, wrap } from "@/components/ui";
import { getContent } from "@/server/content";

type Props = { params: Promise<{ info: string }> };

const find = async (params: Props["params"]) => {
  const { info } = await params;
  return (await getContent()).pages.items.find((item) => item.slug === info);
};

export async function generateStaticParams() {
  return (await getContent()).pages.items.map(({ slug }) => ({ info: slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await find(params);
  return { title: page?.title, description: page?.intro };
}

/** Privacy, terms, and any page added in /admin. */
export default async function InfoPage({ params }: Props) {
  const page = await find(params);
  if (!page) notFound();
  return (
    <>
      <PageHero title={page.title} intro={page.intro} photo={page.photo} />
      <div className={`${wrap} grid items-start gap-12 pb-18 lg:grid-cols-2 lg:gap-15 lg:pb-27 ${page.photo.src ? "pt-18 lg:pt-27" : ""}`}>
        <div className="max-w-prose">
          <Paragraphs text={page.body} />
          {page.link.href && (
            <div className="mt-8">
              <ButtonLink href={page.link.href}>{page.link.label}</ButtonLink>
            </div>
          )}
        </div>
        {page.showMembershipCard && <MembershipCard />}
      </div>
    </>
  );
}
