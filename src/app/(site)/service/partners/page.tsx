import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, Rows, SectionTitle, SmartLink, wrap } from "@/components/ui";
import { getContent } from "@/server/content";

export const metadata: Metadata = { title: "Community Partners" };

export default async function Partners() {
  const { partners } = await getContent();
  return (
    <>
      <PageHero title={partners.title} intro={partners.intro}>
        <ButtonLink href="/contact?about=project">Start a conversation</ButtonLink>
      </PageHero>
      <div className={`${wrap} grid gap-14 pb-18 lg:grid-cols-2 lg:gap-15 lg:pb-27`}>
        <section>
          <SectionTitle>{partners.askTitle}</SectionTitle>
          <div className="mt-8 border-b border-hairline">
            <Rows narrow items={partners.ask} />
          </div>
        </section>
        <section>
          <SectionTitle>{partners.listTitle}</SectionTitle>
          {partners.list.length ? (
            <ul className="mt-8 border-b border-hairline">
              {partners.list.map((partner) => (
                <li key={partner.name} className="border-t border-hairline py-6">
                  <h3 className="font-sans text-xl font-medium tracking-tight">
                    {partner.href ? (
                      <SmartLink href={partner.href} className="underline decoration-black/35 underline-offset-4">
                        {partner.name}
                      </SmartLink>
                    ) : (
                      partner.name
                    )}
                  </h3>
                  <p className="mt-2 leading-normal text-slate">{partner.text}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-8 border-y border-hairline py-6 leading-normal">We’re confirming the names of our partners before we list them here. If your group has worked with us, let us know how you would like to be named.</p>
          )}
        </section>
      </div>
    </>
  );
}
