import type { Metadata } from "next";
import { JoinPath } from "@/components/join-path";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, ItemTitle, Rows, Section, SectionTitle, TextLink } from "@/components/ui";
import { external } from "@/data/club";
import { newMemberGuide, photos, reasons } from "@/data/content";

export const metadata: Metadata = { title: "Membership" };

export default function Membership() {
  return (
    <>
      <PageHero
        title="Give your time where it’s needed"
        intro="Rotary membership is for people who want to give back, build friendships, and take part in service that strengthens the community."
        photo={photos.food}
        position="object-[50%_55%]"
      >
        <ButtonLink href="/events#visit">Visit a meeting</ButtonLink>
        <ButtonLink variant="light" href="#how-to-join">
          How to join
        </ButtonLink>
      </PageHero>

      <Section>
        <SectionTitle>Why people join our club</SectionTitle>
        <ul className="mt-10 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:mt-14">
          {reasons.map((item) => (
            <li key={item.title} className="border-t border-hairline pt-6">
              <ItemTitle>{item.title}</ItemTitle>
              <p className="mt-2 max-w-125 leading-normal text-slate">{item.text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="how-to-join" flush>
        <div className="grid gap-12 lg:grid-cols-[32fr_35fr] lg:gap-15">
          <div className="flex flex-col items-start gap-7">
            <SectionTitle>How to join</SectionTitle>
            <p className="max-w-135 leading-normal">Whether you are ready to join or simply curious, visiting a meeting is the best first step.</p>
            <ButtonLink href="/contact?about=membership">Ask about membership</ButtonLink>
            <p className="max-w-135 text-sm leading-normal text-slate">Not from Lipa City? Rotary International can connect you with a club near you.</p>
            <TextLink href={external.join}>Find a club on rotary.org</TextLink>
          </div>
          <div className="xl:pl-27">
            <JoinPath detailed />
          </div>
        </div>
      </Section>

      <Section id="new-member-guide" navy>
        <div className="grid gap-12 lg:grid-cols-[32fr_35fr] lg:gap-15">
          <div className="flex flex-col items-start gap-7">
            <SectionTitle>A guide for new members</SectionTitle>
            <p className="max-w-130 leading-normal text-white/80">A simple plan for your first year, so you always know what to do next.</p>
            <ButtonLink variant="light" href={external.myRotary}>
              Go to My Rotary
            </ButtonLink>
          </div>
          <Rows navy narrow items={newMemberGuide} />
        </div>
      </Section>
    </>
  );
}
