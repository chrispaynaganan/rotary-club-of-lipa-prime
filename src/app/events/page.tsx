import type { Metadata } from "next";
import { MeetingDetails } from "@/components/blocks";
import { EmailForm } from "@/components/email-form";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, Rows, Section, SectionTitle } from "@/components/ui";
import { calendar, photos } from "@/data/content";

export const metadata: Metadata = { title: "Meetings & Events" };

export default function Events() {
  return (
    <>
      <PageHero title="There’s a seat for you at our next meeting" intro="Attend a club meeting, meet our members, and learn how Rotary service happens locally." photo={photos.handshake} position="object-[50%_35%]">
        <ButtonLink href="#visit">Visit a meeting</ButtonLink>
        <ButtonLink variant="light" href="#calendar">
          View club calendar
        </ButtonLink>
      </PageHero>

      <Section id="visit" navy>
        <div className="grid gap-12 lg:grid-cols-[32fr_35fr] lg:gap-15">
          <div className="flex flex-col gap-7">
            <SectionTitle>When and where we meet</SectionTitle>
            <p className="max-w-130 leading-normal text-white/80">Come as you are and stay as long as you can. A member will introduce you and answer your questions.</p>
          </div>
          <MeetingDetails />
        </div>
      </Section>

      <Section id="rsvp">
        <div className="grid gap-12 lg:grid-cols-[32fr_35fr] lg:gap-15">
          <div>
            <SectionTitle>Tell us you’re coming</SectionTitle>
            <p className="mt-6 max-w-130 leading-normal">We’ll reply with the exact date and directions to the venue.</p>
          </div>
          <EmailForm
            subject="I would like to visit a meeting"
            button="Write my RSVP"
            fields={[
              { name: "name", label: "Name", autoComplete: "name" },
              { name: "email", label: "Email address", type: "email", autoComplete: "email" },
              { name: "people", label: "How many people?", type: "number", value: "1" },
              { name: "club", label: "Your Rotary club, if any", optional: true },
              { name: "message", label: "Anything we should know?", type: "textarea", optional: true },
            ]}
          />
        </div>
      </Section>

      <Section id="calendar" flush>
        <SectionTitle>Club calendar for the rest of this Rotary year</SectionTitle>
        <p className="mt-5 mb-10 max-w-150 leading-normal">We meet twice a month. Rotary clubs around the world also give each month a focus, which guides our topics and projects.</p>
        <div className="border-b border-hairline">
          <Rows items={calendar.map((item) => ({ title: item.month, text: <>Rotary focus: {item.theme}</>, end: <p className="text-sm text-slate">Meetings in the 1st and 3rd week</p> }))} />
        </div>
      </Section>
    </>
  );
}
