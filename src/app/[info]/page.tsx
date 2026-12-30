import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MembershipCard } from "@/components/blocks";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, wrap } from "@/components/ui";
import { external } from "@/data/club";

type Info = { title: string; intro: string; body: string[]; links: { label: string; href: string }[]; card?: boolean };

const pages: Record<string, Info> = {
  "member-login": {
    title: "The member portal isn’t open yet",
    intro: "There is nothing to sign in to here for now.",
    body: [
      "When it opens, members will be able to read club updates, manage basic profile details, and check in at meetings and events.",
      "For your Rotary International account, club goals, and learning courses, use My Rotary.",
    ],
    links: [
      { label: "Go to My Rotary", href: external.myRotary },
      { label: "See the NFC card", href: "/nfc-cards" },
    ],
  },
  "nfc-cards": {
    title: "A membership card you can tap",
    intro: "The club is planning an NFC card for identity, verification, and event check-in.",
    body: [
      "Hold the card near a phone to confirm someone’s membership, or tap it at the door to check in at a meeting. There is no app to install.",
      "The card is still a design. Members will hear from the club when cards can be requested.",
    ],
    links: [{ label: "Ask about NFC cards", href: "/contact?about=other" }],
    card: true,
  },
  privacy: {
    title: "Privacy policy",
    intro: "What this website does with your information.",
    body: [
      "Our forms write your answers into an email that opens in your own email app. Nothing reaches the club until you press send, and this website keeps no copy.",
      "When you email us, the club uses your details only to reply to you or to send the updates you asked for. You can ask us to remove your details at any time.",
      "This website doesn’t use advertising or tracking cookies.",
    ],
    links: [{ label: "Contact the club", href: "/contact" }],
  },
  terms: {
    title: "Terms of use",
    intro: "This website shares information about the Rotary Club of Lipa Prime.",
    body: [
      "Meeting details and activities can change. Please confirm with the club before you travel.",
      "The Rotary name and logo belong to Rotary International. Please ask the club before you reuse our photos, since they show our members and neighbors.",
    ],
    links: [{ label: "Contact the club", href: "/contact" }],
  },
  accessibility: {
    title: "Built for everyone to use",
    intro: "This website is designed to work with a keyboard, a screen reader, larger text, and reduced motion.",
    body: ["If something is hard to read or use, tell us which page you were on and what happened, so we can fix it."],
    links: [{ label: "Report a problem", href: "/contact?about=website" }],
  },
};

type Props = { params: Promise<{ info: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(pages).map((info) => ({ info }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: pages[(await params).info]?.title };
}

export default async function InfoPage({ params }: Props) {
  const page = pages[(await params).info];
  if (!page) notFound();
  return (
    <>
      <PageHero title={page.title} intro={page.intro} />
      <div className={`${wrap} grid items-start gap-12 pb-18 lg:grid-cols-2 lg:gap-15 lg:pb-27`}>
        <div className="max-w-prose space-y-6 text-lg leading-relaxed">
          {page.body.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <div className="flex flex-wrap gap-3 pt-2">
            {page.links.map((link, i) => (
              <ButtonLink key={link.label} variant={i === 0 ? "gold" : "line"} href={link.href}>
                {link.label}
              </ButtonLink>
            ))}
          </div>
        </div>
        {page.card && <MembershipCard />}
      </div>
    </>
  );
}
