import type { Metadata } from "next";
import { MeetingDetails, Values } from "@/components/blocks";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, Paragraphs, Rows, Section, SectionTitle, Split, TextLink } from "@/components/ui";
import { getContent } from "@/server/content";

export const metadata: Metadata = { title: "Our Club" };

export default async function OurClub() {
  const { ourClub, home } = await getContent();
  return (
    <>
      <PageHero title={ourClub.title} intro={ourClub.intro} photo={ourClub.photo}>
        <ButtonLink href="/events#visit">Visit a meeting</ButtonLink>
        <ButtonLink variant={ourClub.photo.src ? "light" : "line"} href="/our-club/officers">
          Meet the officers
        </ButtonLink>
      </PageHero>

      <Section>
        <Split left={<SectionTitle>{ourClub.story.title}</SectionTitle>}>
          <Paragraphs text={ourClub.story.text} />
        </Split>
        <div className="mt-14 lg:mt-18">
          <Values items={home.values} />
        </div>
      </Section>

      <Section flush>
        <SectionTitle>{ourClub.moreTitle}</SectionTitle>
        <div className="mt-10 border-b border-hairline">
          <Rows items={ourClub.more.map((item) => ({ title: item.title, text: item.text, end: item.link.href && <TextLink href={item.link.href}>{item.link.label}</TextLink> }))} />
        </div>
      </Section>

      <Section navy>
        <Split
          left={
            <>
              <SectionTitle>The easiest way to know us is to join us for a meeting.</SectionTitle>
              <ButtonLink href="/events#rsvp">Tell us you’re coming</ButtonLink>
            </>
          }
        >
          <MeetingDetails />
        </Split>
      </Section>
    </>
  );
}
