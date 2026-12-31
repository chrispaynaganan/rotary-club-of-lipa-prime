import type { Metadata } from "next";
import { EmailForm } from "@/components/email-form";
import { PageHero } from "@/components/page-hero";
import { Rows, SectionTitle, wrap } from "@/components/ui";
import { getContent } from "@/server/content";

export const metadata: Metadata = { title: "Volunteer" };

export default async function Volunteer() {
  const { volunteer, settings } = await getContent();
  return (
    <>
      <PageHero title={volunteer.title} intro={volunteer.intro} />
      <div className={`${wrap} grid gap-14 pb-18 lg:grid-cols-[35fr_32fr] lg:gap-15 lg:pb-27`}>
        <EmailForm
          to={settings.email}
          subject="I would like to volunteer"
          button="Offer to volunteer"
          fields={[
            { name: "name", label: "Name", autoComplete: "name" },
            { name: "email", label: "Email address", type: "email", autoComplete: "email" },
            { name: "help", label: "How would you like to help?", type: "textarea", optional: true },
          ]}
        />
        <section>
          <SectionTitle>{volunteer.waysTitle}</SectionTitle>
          <div className="mt-8 border-b border-hairline">
            <Rows narrow items={volunteer.ways} />
          </div>
        </section>
      </div>
    </>
  );
}
