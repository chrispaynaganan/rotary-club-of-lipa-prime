import type { Metadata } from "next";
import { ProjectItem } from "@/components/blocks";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, Rows, Section, SectionTitle, Split, TextLink } from "@/components/ui";
import { getContent } from "@/server/content";

export const metadata: Metadata = { title: "Service Projects" };

export default async function Service() {
  const { service, projects, partners } = await getContent();
  return (
    <>
      <PageHero title={service.title} intro={service.intro} photo={service.photo}>
        <ButtonLink href="/service/volunteer">Volunteer with us</ButtonLink>
        <ButtonLink variant={service.photo.src ? "light" : "line"} href="/service/partners">
          Partner on a project
        </ButtonLink>
      </PageHero>

      <Section id="projects">
        <SectionTitle>{service.projectsTitle}</SectionTitle>
        <div className="mt-10 grid gap-x-8 gap-y-14 lg:mt-14 lg:grid-cols-2">
          {projects.items.map((project) => (
            <ProjectItem key={project.slug} project={project} sizes="(min-width: 64rem) 50vw, 100vw" />
          ))}
        </div>
      </Section>

      <Section flush>
        <SectionTitle>{service.waysTitle}</SectionTitle>
        <div className="mt-10 border-b border-hairline">
          <Rows items={service.ways.map((way) => ({ title: way.title, text: way.text, end: way.link.href && <TextLink href={way.link.href === "/service#projects" ? "#projects" : way.link.href}>{way.link.label}</TextLink> }))} />
        </div>
      </Section>

      <Section navy>
        <Split
          left={
            <>
              <SectionTitle>{partners.title}</SectionTitle>
              <p className="max-w-130 leading-normal text-white/80">{partners.intro}</p>
              <ButtonLink href="/contact?about=project">Start a conversation</ButtonLink>
            </>
          }
        >
          <Rows navy narrow items={partners.ask} />
        </Split>
      </Section>
    </>
  );
}
