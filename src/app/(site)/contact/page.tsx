import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactForm } from "@/components/contact-form";
import { PageHero } from "@/components/page-hero";
import { Rows, TextLink, wrap } from "@/components/ui";
import { scheduleText } from "@/lib/dates";
import { getContent } from "@/server/content";

export const metadata: Metadata = { title: "Contact" };

export default async function Contact() {
  const { contact, settings } = await getContent();
  return (
    <>
      <PageHero title={contact.title} intro={contact.intro} />
      <div className={`${wrap} grid gap-14 pb-18 lg:grid-cols-[35fr_32fr] lg:gap-15 lg:pb-27`}>
        <div className="min-h-120">
          <Suspense>
            <ContactForm to={settings.email} topics={contact.topics} />
          </Suspense>
        </div>
        <div className="border-b border-hairline lg:self-start">
          <Rows
            narrow
            items={[
              {
                title: "Email",
                text: (
                  <a href={`mailto:${settings.email}`} className="break-words text-black underline decoration-black/35 underline-offset-4">
                    {settings.email}
                  </a>
                ),
              },
              { title: "Meetings", text: scheduleText(settings.meeting) },
              { title: "Venue", text: settings.meeting.venue },
              { title: "Visiting?", text: <TextLink href="/events#rsvp">Send an RSVP</TextLink> },
            ]}
          />
        </div>
      </div>
    </>
  );
}
