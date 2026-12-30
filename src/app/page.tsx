import Image from "next/image";
import { MeetingDetails, MembershipCard, NewsList, ProjectItem } from "@/components/blocks";
import { HomeHero } from "@/components/home-hero";
import { JoinPath } from "@/components/join-path";
import { ButtonLink, Heading, ItemTitle, Rows, Section, SectionTitle, TextLink, wrap } from "@/components/ui";
import { highlights, memberTools, photos, projects, values, waysWeServe } from "@/data/content";

export default function Home() {
  return (
    <>
      <HomeHero />

      <section aria-label="What the club is known for" className={`${wrap} pt-9 pb-8`}>
        <ul className="grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((item) => (
            <li key={item.title}>
              <Image src={`/icons/${item.icon}.svg`} alt="" width={30} height={30} unoptimized />
              <h2 className="mt-5">{item.title}</h2>
              <p className="mt-2 max-w-82 text-sm leading-snug text-slate">{item.text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-9 text-xs text-slate italic">**People of Action is Rotary’s global message for showing how members turn ideas, skills, and compassion into meaningful service.</p>
      </section>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[32fr_51fr] lg:gap-15">
          <div className="flex flex-col justify-between gap-8">
            <SectionTitle>About Our Club</SectionTitle>
            <div className="flex flex-col items-start gap-6 leading-normal">
              <p>The Rotary Club of Lipa Prime is a community of members committed to serving others, strengthening local connections, and supporting projects that make a meaningful difference in Lipa City.</p>
              <p>Through regular meetings, service activities, and partnerships, our club creates opportunities for people to lead, volunteer, and build friendships rooted in shared purpose.</p>
              <ButtonLink variant="line" href="/our-club">
                Learn about our club
              </ButtonLink>
            </div>
          </div>
          <Image {...photos.handshake} alt={photos.handshake.alt} sizes="(min-width: 64rem) 55vw, 100vw" className="aspect-4/3 w-full object-cover lg:aspect-auto lg:h-140" />
        </div>
        <ul className="mt-12 grid gap-8 md:grid-cols-3 lg:mt-16">
          {values.map((item) => (
            <li key={item.title} className="border-t border-hairline pt-6">
              <ItemTitle>{item.title}</ItemTitle>
              <p className="mt-2 max-w-90 text-sm leading-normal text-slate">{item.text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section flush>
        <Heading title="Turning Rotary values into real community action." text="Our club supports hands-on projects that respond to local needs, uplift communities, and bring members together in service.">
          <ButtonLink href="/service">See our projects</ButtonLink>
        </Heading>
        <div className="mt-12 grid gap-x-8 gap-y-12 lg:mt-16 lg:grid-cols-[1fr_32.25rem]">
          {projects.slice(0, 2).map((project) => (
            <ProjectItem key={project.id} project={project} sizes="(min-width: 64rem) 60vw, 100vw" />
          ))}
        </div>
        <div className="mt-14 border-b border-hairline">
          <Rows items={waysWeServe.map((way) => ({ title: way.title, text: way.text, end: <TextLink href={way.link.href}>{way.link.label}</TextLink> }))} />
        </div>
      </Section>

      <Section navy>
        <div className="grid gap-12 lg:grid-cols-[32fr_35fr] lg:gap-15">
          <div className="flex flex-col items-start gap-7">
            <SectionTitle>Join us at an upcoming meeting or club activity.</SectionTitle>
            <p className="max-w-130 leading-normal text-white/80">Guests are welcome to attend a club meeting, meet our members, and learn how Rotary service happens locally.</p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/events#visit">Visit a meeting</ButtonLink>
              <ButtonLink variant="light" href="/events#calendar">
                View club calendar
              </ButtonLink>
            </div>
          </div>
          <MeetingDetails />
        </div>
      </Section>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[32fr_35fr] lg:gap-15">
          <div className="flex flex-col items-start gap-7">
            <SectionTitle>Looking for a meaningful way to serve?</SectionTitle>
            <p className="max-w-135 leading-normal">
              Rotary membership is for people who want to give back, build friendships, and take part in service that strengthens the community. Whether you are ready to join or simply curious, visiting a meeting is the best first step.
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/events#visit">Visit a meeting</ButtonLink>
              <ButtonLink variant="line" href="/membership#how-to-join">
                How to join
              </ButtonLink>
            </div>
          </div>
          <div className="xl:pl-27">
            <JoinPath />
          </div>
        </div>
      </Section>

      <Section flush>
        <div className="grid items-center gap-12 lg:grid-cols-[32fr_35fr] lg:gap-15">
          <MembershipCard />
          <div className="flex flex-col gap-7">
            <SectionTitle>A simpler way for members to stay connected.</SectionTitle>
            <p className="leading-normal">Members will be able to access club updates, manage basic profile details, and use digital membership tools designed to support club participation.</p>
            <Rows narrow items={memberTools} />
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/member-login">Member login</ButtonLink>
              <ButtonLink variant="line" href="/nfc-cards">
                Learn about NFC cards
              </ButtonLink>
            </div>
          </div>
        </div>
      </Section>

      <Section flush>
        <Heading title="Stories, announcements, and service updates from the club." text="Stay updated on club activities, service projects, member highlights, and upcoming opportunities to get involved.">
          <ButtonLink variant="line" href="/news">
            View all news
          </ButtonLink>
        </Heading>
        <div className="mt-12 lg:mt-16">
          <NewsList />
        </div>
      </Section>
    </>
  );
}
