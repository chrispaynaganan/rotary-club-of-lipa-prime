import type { Metadata } from "next";
import { ProjectItem } from "@/components/blocks";
import { EmailForm } from "@/components/email-form";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, Rows, Section, SectionTitle, TextLink } from "@/components/ui";
import { photos, projects, waysWeServe } from "@/data/content";

export const metadata: Metadata = { title: "Service Projects" };

export default function Service() {
  return (
    <>
      <PageHero title="Service that starts where we live" intro="We support hands-on projects that respond to local needs, uplift communities, and bring members together in service." photo={photos.cleanUp}>
        <ButtonLink href="#volunteer">Volunteer with us</ButtonLink>
        <ButtonLink variant="light" href="#partners">
          Partner on a project
        </ButtonLink>
      </PageHero>

      <Section id="projects">
        <SectionTitle>Recent projects</SectionTitle>
        <div className="mt-10 grid gap-x-8 gap-y-14 lg:mt-14 lg:grid-cols-2">
          {projects.map((project) => (
            <ProjectItem key={project.id} project={project} sizes="(min-width: 64rem) 50vw, 100vw" />
          ))}
        </div>
      </Section>

      <Section flush>
        <SectionTitle>Where we focus our time</SectionTitle>
        <div className="mt-10 border-b border-hairline">
          <Rows items={waysWeServe.map((way) => ({ title: way.title, text: way.text, end: <TextLink href={way.link.href === "/service#projects" ? "#projects" : way.link.href}>{way.link.label}</TextLink> }))} />
        </div>
      </Section>

      <Section id="partners" navy>
        <div className="grid gap-12 lg:grid-cols-[32fr_35fr] lg:gap-15">
          <div className="flex flex-col items-start gap-7">
            <SectionTitle>Have a project that needs more hands?</SectionTitle>
            <p className="max-w-130 leading-normal text-white/80">Barangays, schools, businesses, and other groups are welcome to write to us. Tell us what you are planning and what you need, and we will discuss it as a club.</p>
            <ButtonLink href="/contact?about=project">Start a conversation</ButtonLink>
          </div>
          <Rows
            navy
            narrow
            items={[
              { title: "The need", text: "Who the project is for, and what would change for them." },
              { title: "The place", text: "Where it will happen, and when." },
              { title: "Our part", text: "The volunteers, supplies, or contacts you are looking for." },
            ]}
          />
        </div>
      </Section>

      <Section id="volunteer">
        <div className="grid gap-12 lg:grid-cols-[32fr_35fr] lg:gap-15">
          <div>
            <SectionTitle>Volunteer on our next activity</SectionTitle>
            <p className="mt-6 max-w-130 leading-normal">You don’t need to be a member to help. Tell us how you’d like to take part, and we’ll let you know when the next activity is set.</p>
          </div>
          <EmailForm
            subject="I would like to volunteer"
            button="Offer to volunteer"
            fields={[
              { name: "name", label: "Name", autoComplete: "name" },
              { name: "email", label: "Email address", type: "email", autoComplete: "email" },
              { name: "help", label: "How would you like to help?", type: "textarea", optional: true },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
