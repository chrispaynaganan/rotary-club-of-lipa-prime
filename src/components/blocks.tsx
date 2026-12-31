import Image from "next/image";
import Link from "next/link";
import type { NewsItem, Project } from "@/content/defaults";
import { longDate, scheduleText } from "@/lib/dates";
import { getContent } from "@/server/content";
import { ItemTitle, Rows } from "./ui";

export function ProjectItem({ project, className = "", sizes }: { project: Project; className?: string; sizes: string }) {
  return (
    <article id={project.slug} className={className}>
      <Link href={`/service/${project.slug}`} className="group block">
        {project.photo.src && (
          <div className="relative aspect-4/3 overflow-hidden lg:aspect-auto lg:h-125">
            <Image src={project.photo.src} alt={project.photo.alt} fill sizes={sizes} style={{ objectPosition: `50% ${project.photo.focus}%` }} className="object-cover" />
          </div>
        )}
        <p className="squircle mt-4.5 mb-4 inline-block rounded-lg bg-gold/15 px-2.5 py-1 font-sans text-xs text-gold-ink">{project.area || "Area of focus to be confirmed"}</p>
        <h3 className="font-sans text-xl font-medium tracking-tight decoration-1 underline-offset-4 group-hover:underline">{project.title}</h3>
        <p className="mt-2 max-w-110 text-sm leading-normal text-slate">{project.summary}</p>
        <p className="mt-2 text-sm text-slate italic">{longDate(project.date) || "Date to be confirmed"}</p>
      </Link>
    </article>
  );
}

export async function MeetingDetails() {
  const { city, province, meeting } = (await getContent()).settings;
  const { weekday, venue, address, guests } = meeting;
  const place = address ? `${address}, ${city}` : `${city}, ${province}`;
  return (
    <Rows
      navy
      narrow
      items={[
        { title: "Regular meeting", text: weekday ? scheduleText(meeting) : `${scheduleText(meeting)}. Ask us for the exact date before you come.` },
        { title: "Venue", text: venue },
        {
          title: "Location",
          text: address ? (
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venue}, ${place}`)}`} className="underline underline-offset-4">
              {place}
            </a>
          ) : (
            place
          ),
        },
        { title: "Guests", text: guests },
      ]}
    />
  );
}

export const newestFirst = (items: NewsItem[]) => [...items].sort((a, b) => b.date.localeCompare(a.date));

export function NewsList({ items }: { items: NewsItem[] }) {
  return (
    <ul className="border-b border-hairline">
      {items.map((item) => (
        <li key={item.slug} className="border-t border-hairline">
          <Link href={`/news/${item.slug}`} className="group grid items-baseline gap-x-8 gap-y-2 py-7 md:grid-cols-[13rem_1fr_auto]">
            <span className="text-sm text-slate italic">{item.category}</span>
            <span className="font-sans text-xl font-medium tracking-tight decoration-1 underline-offset-4 group-hover:underline">{item.title}</span>
            <span className="text-sm text-slate">{longDate(item.date)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Values({ items }: { items: { title: string; text: string }[] }) {
  return (
    <ul className="grid gap-8 md:grid-cols-3">
      {items.map((item) => (
        <li key={item.title} className="border-t border-hairline pt-6">
          <ItemTitle>{item.title}</ItemTitle>
          <p className="mt-2 max-w-90 text-sm leading-normal text-slate">{item.text}</p>
        </li>
      ))}
    </ul>
  );
}

export function MembershipCard() {
  return (
    <div className="grid place-items-center bg-stage px-5 py-14 sm:py-21">
      <div role="img" aria-label="Design of the club's planned NFC membership card" className="squircle flex aspect-107/68 w-full max-w-107 flex-col justify-between rounded-bar bg-navy p-5 text-white shadow-2xl shadow-navy/40 sm:p-7">
        <Image src="/logo-reversed.png" alt="" width={811} height={169} className="h-8 w-auto self-start sm:h-9" />
        <div className="flex items-end justify-between">
          <div>
            <p className="font-sans text-lg font-medium tracking-tight sm:text-xl">Member name</p>
            <p className="mt-1 text-sm text-white/75">Member ID</p>
          </div>
          <svg aria-hidden viewBox="0 0 28 28" fill="none" className="size-7 text-gold">
            <path d="M8 10c1.6 2.6 1.6 5.4 0 8M13 7c2.8 4.4 2.8 9.6 0 14M18 4c4 6.3 4 13.7 0 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
