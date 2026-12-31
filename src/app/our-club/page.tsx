import type { Metadata } from "next";
import { MeetingDetails } from "@/components/blocks";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, ItemTitle, Rows, Section, SectionTitle } from "@/components/ui";
import { officers, photos, presidentMessage, values } from "@/data/content";

export const metadata: Metadata = { title: "Our Club" };

export default function OurClub() {
  return (
    <>
      <PageHero
        title="Neighbors who show up for Lipa City"
        intro="We are leaders, professionals, and volunteers who meet regularly, serve together, and look after the community we live in."
        photo={photos.handshake}
        position="object-[50%_35%]"
      >
        <ButtonLink href="/events#visit">Visit a meeting</ButtonLink>
        <ButtonLink variant="light" href="#officers">
          Meet the officers
        </ButtonLink>
      </PageHero>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[32fr_35fr] lg:gap-15">
          <SectionTitle>What brings our members together</SectionTitle>
          <div className="space-y-6 text-lg leading-relaxed">
            <p>The Rotary Club of Lipa Prime is a community of members committed to serving others, strengthening local connections, and supporting projects that make a meaningful difference in Lipa City.</p>
            <p>Through regular meetings, service activities, and partnerships, our club creates opportunities for people to lead, volunteer, and build friendships rooted in shared purpose.</p>
            <p>We are part of Rotary District 3820, together with clubs across Laguna, Batangas, Quezon, Marinduque, Oriental Mindoro, and Bicol.</p>
            <p>We also sponsor the Rotaract Club of UB Lipa Prime at the University of Batangas Lipa Campus, where young adults lead their own service projects.</p>
          </div>
        </div>
        <ul className="mt-14 grid gap-8 md:grid-cols-3 lg:mt-18">
          {values.map((item) => (
            <li key={item.title} className="border-t border-hairline pt-6">
              <ItemTitle>{item.title}</ItemTitle>
              <p className="mt-2 max-w-90 leading-normal text-slate">{item.text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="officers" flush>
        <SectionTitle>Club officers and who to ask</SectionTitle>
        <p className="mt-5 mb-10 max-w-150 leading-normal">Officers serve for one Rotary year, from July 1 to June 30.</p>
        <div className="border-b border-hairline">
          <Rows items={officers.map((officer) => ({ title: officer.role, text: officer.helps, end: <p className={officer.name ? "font-sans font-medium" : "text-sm text-slate italic"}>{officer.name ?? "Name to be confirmed"}</p> }))} />
        </div>
      </Section>

      <Section id="message" flush>
        <div className="grid gap-8 lg:grid-cols-[32fr_35fr] lg:gap-15">
          <SectionTitle>A message from our president</SectionTitle>
          <div className="space-y-6 text-lg leading-relaxed">
            {presidentMessage.length > 0 ? presidentMessage.map((text) => <p key={text}>{text}</p>) : <p className="text-slate">The president’s message for this Rotary year will be published here.</p>}
          </div>
        </div>
      </Section>

      <Section navy>
        <div className="grid gap-12 lg:grid-cols-[32fr_35fr] lg:gap-15">
          <div className="flex flex-col items-start gap-7">
            <SectionTitle>The easiest way to know us is to join us for a meeting.</SectionTitle>
            <ButtonLink href="/events#visit">Tell us you’re coming</ButtonLink>
          </div>
          <MeetingDetails />
        </div>
      </Section>
    </>
  );
}
