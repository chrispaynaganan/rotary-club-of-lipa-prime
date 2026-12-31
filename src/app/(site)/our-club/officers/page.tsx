import type { Metadata } from "next";
import Image from "next/image";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, wrap } from "@/components/ui";
import { getContent } from "@/server/content";

export const metadata: Metadata = { title: "Club Officers" };

export default async function Officers() {
  const { officers } = await getContent();
  return (
    <>
      <PageHero title={officers.title} intro={officers.intro}>
        <ButtonLink href="/contact">Contact the club</ButtonLink>
      </PageHero>
      <ul className={`${wrap} grid gap-x-8 pb-18 md:grid-cols-2 lg:pb-27`}>
        {officers.list.map((officer) => (
          <li key={officer.role} className="flex gap-5 border-t border-hairline py-6">
            {officer.photo.src && (
              <div className="squircle relative size-24 shrink-0 overflow-hidden rounded-xl">
                <Image src={officer.photo.src} alt={officer.photo.alt} fill sizes="96px" style={{ objectPosition: `50% ${officer.photo.focus}%` }} className="object-cover" />
              </div>
            )}
            <div>
              <h2 className="font-sans text-xl font-medium tracking-tight">{officer.role}</h2>
              <p className={officer.name ? "mt-1" : "mt-1 text-slate italic"}>{officer.name || "Name to be confirmed"}</p>
              <p className="mt-2 text-sm leading-normal text-slate">{officer.helps}</p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
