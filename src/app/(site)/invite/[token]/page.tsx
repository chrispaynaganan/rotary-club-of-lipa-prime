import type { Metadata } from "next";
import { ActionForm, control, Labeled } from "@/components/action-form";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, wrap } from "@/components/ui";
import { setPassword } from "@/server/actions";
import { sha } from "@/server/auth";
import { db, hasDatabase, ready } from "@/server/db";

export const metadata: Metadata = { title: "Choose a Password", referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (hasDatabase) await ready();
  const [person] = hasDatabase ? await db()`select u.name, u.email from club.links l join club.users u on u.id = l.user_id where l.token = ${sha(token)} and l.expires_at > now() and u.active` : [];

  if (!person) {
    return (
      <PageHero title="This link no longer works" intro="Sign-in links work once and expire after 7 days. Ask the person who sent it for a new one.">
        <ButtonLink href="/member-login">Go to member login</ButtonLink>
      </PageHero>
    );
  }

  return (
    <>
      <PageHero title={`Welcome, ${person.name}`} intro="Choose a password to open your account." />
      <div className={`${wrap} pb-18 lg:pb-27`}>
        <div className="max-w-110">
          <ActionForm action={setPassword} button="Save and sign in">
            <input type="hidden" name="token" value={token} />
            <Labeled label="Email address">
              <input readOnly value={person.email} autoComplete="username" className={control} />
            </Labeled>
            <Labeled label="New password" hint="At least 10 characters. A few unrelated words work well.">
              <input name="password" type="password" required minLength={10} autoComplete="new-password" className={control} />
            </Labeled>
          </ActionForm>
        </div>
      </div>
    </>
  );
}
