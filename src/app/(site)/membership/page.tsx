import type { Metadata } from "next";
import { JoinPath } from "@/components/join-path";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, ItemTitle, Rows, Section, SectionTitle, Split, TextLink } from "@/components/ui";
import { getContent } from "@/server/content";

export const metadata: Metadata = { title: "Membership" };

export default async function Membership() {
  const { membership, guide } = await getContent();
  return (
    <>
      <PageHero title={membership.title} intro={membership.intro} photo={membership.photo}>
        <ButtonLink href="/events#visit">Visit a meeting</ButtonLink>
        <ButtonLink variant={membership.photo.src ? "light" : "line"} href="#how-to-join">
          How to join
        </ButtonLink>
      </PageHero>

      <Section>
        <SectionTitle>{membership.reasonsTitle}</SectionTitle>
        <ul className="mt-10 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:mt-14">
          {membership.reasons.map((item) => (
            <li key={item.title} className="border-t border-hairline pt-6">
              <ItemTitle>{item.title}</ItemTitle>
              <p className="mt-2 max-w-125 leading-normal text-slate">{item.text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="how-to-join" flush>
        <Split
          left={
            <>
              <SectionTitle>{membership.joinTitle}</SectionTitle>
              <p className="max-w-135 leading-normal">{membership.joinText}</p>
              <ButtonLink href="/contact?about=membership">Ask about membership</ButtonLink>
              <p className="max-w-135 text-sm leading-normal text-slate">Not from Lipa City? Rotary International can connect you with a club near you.</p>
              <TextLink href="https://www.rotary.org/en/get-involved/join">Find a club on rotary.org</TextLink>
            </>
          }
        >
          <div className="xl:pl-27">
            <JoinPath detailed steps={membership.steps} />
          </div>
        </Split>
      </Section>

      <Section navy>
        <Split
          left={
            <>
              <SectionTitle>{guide.title}</SectionTitle>
              <p className="max-w-130 leading-normal text-white/80">{guide.intro}</p>
              <ButtonLink variant="light" href="/membership/new-member-guide">
                Open the guide
              </ButtonLink>
            </>
          }
        >
          <Rows navy narrow items={guide.steps.slice(0, 3)} />
        </Split>
      </Section>
    </>
  );
}
