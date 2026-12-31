import type { Metadata } from "next";
import { MeetingDetails } from "@/components/blocks";
import { CalendarButton, ClubCalendar } from "@/components/calendar";
import { EmailForm } from "@/components/email-form";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, Section, SectionTitle, Split } from "@/components/ui";
import { calendarInfo } from "@/server/calendar-info";
import { getContent } from "@/server/content";

export const metadata: Metadata = { title: "Meetings & Events" };

export default async function Events() {
  const { events, settings } = await getContent();
  const calendar = await calendarInfo();
  return (
    <>
      <PageHero title={events.title} intro={events.intro} photo={events.photo}>
        <ButtonLink href="#visit">Visit a meeting</ButtonLink>
        <CalendarButton variant={events.photo.src ? "light" : "line"} {...calendar} />
      </PageHero>

      <Section id="calendar">
        <SectionTitle>{events.calendar.title}</SectionTitle>
        <p className="mt-5 mb-10 max-w-150 leading-normal">{events.calendar.text}</p>
        <ClubCalendar {...calendar} />
      </Section>

      <Section id="visit" navy>
        <Split
          left={
            <>
              <SectionTitle>{events.visit.title}</SectionTitle>
              <p className="max-w-130 leading-normal text-white/80">{events.visit.text}</p>
            </>
          }
        >
          <MeetingDetails />
        </Split>
      </Section>

      <Section id="rsvp">
        <Split
          left={
            <>
              <SectionTitle>{events.rsvp.title}</SectionTitle>
              <p className="max-w-130 leading-normal">{events.rsvp.text}</p>
            </>
          }
        >
          <EmailForm
            to={settings.email}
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
        </Split>
      </Section>
    </>
  );
}
