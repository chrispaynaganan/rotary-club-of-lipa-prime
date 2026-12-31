import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, Paragraphs, Rows, Section } from "@/components/ui";
import { longDate } from "@/lib/dates";
import { getContent } from "@/server/content";

type Props = { params: Promise<{ slug: string }> };

const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return (await getContent()).projects.items.find((item) => item.slug === slug);
};

export async function generateStaticParams() {
  return (await getContent()).projects.items.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await find(params);
  return { title: project?.title, description: project?.summary };
}

export default async function ProjectPage({ params }: Props) {
  const project = await find(params);
  if (!project) notFound();
  return (
    <>
      <PageHero title={project.title} intro={project.summary} photo={project.photo} />
      <Section flush={!project.photo.src}>
        <div className="grid gap-12 lg:grid-cols-[35fr_32fr] lg:gap-15">
          <div className="max-w-prose">
            <Paragraphs text={project.body} />
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/service/volunteer">Volunteer with us</ButtonLink>
              <ButtonLink variant="line" href="/service#projects">
                All projects
              </ButtonLink>
            </div>
          </div>
          <div className="border-b border-hairline lg:self-start">
            <Rows
              narrow
              items={[
                { title: "Date", text: longDate(project.date) || "To be confirmed" },
                { title: "Place", text: project.place || "To be confirmed" },
                { title: "Area of focus", text: project.area || "To be confirmed" },
              ]}
            />
          </div>
        </div>
      </Section>
    </>
  );
}
