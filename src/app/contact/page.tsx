import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactForm } from "@/components/contact-form";
import { PageHero } from "@/components/page-hero";
import { Rows, TextLink, wrap } from "@/components/ui";
import { club } from "@/data/club";

export const metadata: Metadata = { title: "Contact" };

export default function Contact() {
  return (
    <>
      <PageHero title="How can we help?" intro="Ask about membership, meetings, volunteering, or working with us on a project." />
      <div className={`${wrap} grid gap-14 pb-18 lg:grid-cols-[35fr_32fr] lg:gap-15 lg:pb-27`}>
        <div className="min-h-120">
          <Suspense>
            <ContactForm />
          </Suspense>
        </div>
        <div className="border-b border-hairline lg:self-start">
          <Rows
            narrow
            items={[
              { title: "Email", text: <a href={`mailto:${club.email}`} className="break-words text-black underline decoration-black/35 underline-offset-4">{club.email}</a> },
              { title: "Meetings", text: club.meeting.schedule },
              { title: "Venue", text: club.meeting.venue },
              { title: "Visiting?", text: <TextLink href="/events#rsvp">Send an RSVP</TextLink> },
            ]}
          />
        </div>
      </div>
    </>
  );
}
