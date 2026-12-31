import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, Paragraphs, Section } from "@/components/ui";
import { getContent } from "@/server/content";

export const metadata: Metadata = { title: "Our Rotaract Club" };

export default async function Rotaract() {
  const { rotaract } = await getContent();
  return (
    <>
      <PageHero title={rotaract.title} intro={rotaract.intro} photo={rotaract.photo} />
      <Section flush={!rotaract.photo.src}>
        <div className="max-w-prose">
          <Paragraphs text={rotaract.body} />
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/contact?about=rotaract">Ask about joining</ButtonLink>
            <ButtonLink variant="line" href="https://rotary-district-3820.vercel.app/clubs/rotaract-ub-lipa-prime">
              See it in the district directory
            </ButtonLink>
          </div>
        </div>
      </Section>
    </>
  );
}
