import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, Rows, wrap } from "@/components/ui";
import { getContent } from "@/server/content";

export const metadata: Metadata = { title: "New Member Guide" };

export default async function NewMemberGuide() {
  const { guide } = await getContent();
  return (
    <>
      <PageHero title={guide.title} intro={guide.intro}>
        <ButtonLink href="https://my.rotary.org">Go to My Rotary</ButtonLink>
        <ButtonLink variant="line" href="/our-club/officers">
          Who to ask
        </ButtonLink>
      </PageHero>
      <div className={`${wrap} pb-18 lg:pb-27`}>
        <div className="border-b border-hairline">
          <Rows items={guide.steps} />
        </div>
      </div>
    </>
  );
}
