import type { Metadata } from "next";
import Image from "next/image";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, Paragraphs, wrap } from "@/components/ui";
import { getContent } from "@/server/content";

export const metadata: Metadata = { title: "President’s Message" };

export default async function PresidentsMessage() {
  const { president } = await getContent();
  return (
    <>
      <PageHero title={president.title} intro={president.intro} />
      <div className={`${wrap} grid items-start gap-10 pb-18 lg:grid-cols-[1fr_1.6fr] lg:gap-15 lg:pb-27`}>
        {president.photo.src && (
          <div className="relative aspect-4/5 w-full max-w-110">
            <Image src={president.photo.src} alt={president.photo.alt} fill sizes="(min-width: 64rem) 35vw, 100vw" style={{ objectPosition: `50% ${president.photo.focus}%` }} className="object-cover" />
          </div>
        )}
        <div className="max-w-prose">
          {president.message ? <Paragraphs text={president.message} /> : <p className="text-lg leading-relaxed">The president’s message for the {president.rotaryYear} Rotary year will be published here soon. Until then, come and meet us at a club meeting.</p>}
          {president.name && (
            <p className="mt-8 font-sans font-medium">
              {president.name}
              <span className="block text-sm font-normal text-slate">President, {president.rotaryYear}</span>
            </p>
          )}
          <div className="mt-8">
            <ButtonLink href="/events#visit">Visit a meeting</ButtonLink>
          </div>
        </div>
      </div>
    </>
  );
}
