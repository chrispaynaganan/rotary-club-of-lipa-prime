import Image from "next/image";
import { MeetingDetails, MembershipCard, newestFirst, NewsList, ProjectItem, Values } from "@/components/blocks";
import { CalendarButton } from "@/components/calendar";
import { HomeHero } from "@/components/home-hero";
import { JoinPath } from "@/components/join-path";
import { ButtonLink, Heading, Paragraphs, Rows, Section, SectionTitle, Split, TextLink, wrap } from "@/components/ui";
import { calendarInfo } from "@/server/calendar-info";
import { getContent } from "@/server/content";

const icons = ["wheel", "handshake", "people", "star"];

export default async function Home() {
  const { home, settings, service, projects, membership, news } = await getContent();
  const calendar = await calendarInfo();
  const { photo } = home.about;

  return (
    <>
      <HomeHero headline={home.headline} text={settings.description} slides={home.slides} />

      <section aria-label="What the club is known for" className={`${wrap} pt-9 pb-8`}>
        <ul className="grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          {home.highlights.map((item, i) => (
            <li key={item.title}>
              <Image src={`/icons/${icons[i % icons.length]}.svg`} alt="" width={30} height={30} unoptimized />
              <h2 className="mt-5">{item.title}</h2>
              <p className="mt-2 max-w-82 text-sm leading-snug text-slate">{item.text}</p>
            </li>
          ))}
        </ul>
        {home.highlightsNote && <p className="mt-9 text-xs text-slate italic">{home.highlightsNote}</p>}
      </section>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[32fr_51fr] lg:gap-15">
          <div className="flex flex-col justify-between gap-8">
            <SectionTitle>{home.about.title}</SectionTitle>
            <div className="flex flex-col items-start gap-6">
              <Paragraphs text={home.about.text} className="space-y-6 leading-normal" />
              <ButtonLink variant="line" href="/our-club">
                Learn about our club
              </ButtonLink>
            </div>
          </div>
          {photo.src && (
            <div className="relative aspect-4/3 lg:aspect-auto lg:h-140">
              <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 64rem) 55vw, 100vw" style={{ objectPosition: `50% ${photo.focus}%` }} className="object-cover" />
            </div>
          )}
        </div>
        <div className="mt-12 lg:mt-16">
          <Values items={home.values} />
        </div>
      </Section>

      <Section flush>
        <Heading title={home.service.title} text={home.service.text}>
          <ButtonLink href="/service">See our projects</ButtonLink>
        </Heading>
        <div className="mt-12 grid gap-x-8 gap-y-12 lg:mt-16 lg:grid-cols-[1fr_32.25rem]">
          {projects.items.slice(0, 2).map((project) => (
            <ProjectItem key={project.slug} project={project} sizes="(min-width: 64rem) 60vw, 100vw" />
          ))}
        </div>
        <div className="mt-14 border-b border-hairline">
          <Rows items={service.ways.map((way) => ({ title: way.title, text: way.text, end: way.link.href && <TextLink href={way.link.href}>{way.link.label}</TextLink> }))} />
        </div>
      </Section>

      <Section navy>
        <Split
          left={
            <>
              <SectionTitle>{home.meetings.title}</SectionTitle>
              <p className="max-w-130 leading-normal text-white/80">{home.meetings.text}</p>
              <div className="flex flex-wrap gap-3">
                <ButtonLink href="/events#visit">Visit a meeting</ButtonLink>
                <CalendarButton {...calendar} />
              </div>
            </>
          }
        >
          <MeetingDetails />
        </Split>
      </Section>

      <Section>
        <Split
          left={
            <>
              <SectionTitle>{home.membership.title}</SectionTitle>
              <p className="max-w-135 leading-normal">{home.membership.text}</p>
              <div className="flex flex-wrap gap-3">
                <ButtonLink href="/events#visit">Visit a meeting</ButtonLink>
                <ButtonLink variant="line" href="/membership#how-to-join">
                  How to join
                </ButtonLink>
              </div>
            </>
          }
        >
          <div className="xl:pl-27">
            <JoinPath steps={membership.steps} />
          </div>
        </Split>
      </Section>

      <Section flush>
        <div className="grid items-center gap-12 lg:grid-cols-[32fr_35fr] lg:gap-15">
          <MembershipCard />
          <div className="flex flex-col gap-7">
            <SectionTitle>{home.members.title}</SectionTitle>
            <p className="leading-normal">{home.members.text}</p>
            <Rows narrow items={home.members.tools} />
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
        <Heading title={home.news.title} text={home.news.text}>
          <ButtonLink variant="line" href="/news">
            View all news
          </ButtonLink>
        </Heading>
        <div className="mt-12 lg:mt-16">
          <NewsList items={newestFirst(news.items).slice(0, 3)} />
        </div>
      </Section>
    </>
  );
}
