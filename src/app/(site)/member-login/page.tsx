import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm, control, Labeled } from "@/components/action-form";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, TextLink, wrap } from "@/components/ui";
import { isStaff } from "@/lib/access";
import { signIn } from "@/server/actions";
import { currentUser } from "@/server/auth";
import { hasDatabase } from "@/server/db";

export const metadata: Metadata = { title: "Member Login" };

export default async function MemberLogin({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  const user = await currentUser();
  if (user) redirect(isStaff(user) ? "/admin" : "/members");

  if (!hasDatabase) {
    return (
      <PageHero title="The member area isn’t open yet" intro="When it opens, members will be able to read meeting minutes and keep their details up to date. For your Rotary International account, use My Rotary.">
        <ButtonLink href="https://my.rotary.org">Go to My Rotary</ButtonLink>
        <ButtonLink variant="line" href="/contact?about=membership">
          Contact the club
        </ButtonLink>
      </PageHero>
    );
  }

  return (
    <>
      <PageHero title="Member login" intro="Sign in to read meeting minutes, update your details, or manage the website." />
      <div className={`${wrap} pb-18 lg:pb-27`}>
        <div className="max-w-110">
          <ActionForm action={signIn} button="Sign in">
            <input type="hidden" name="next" value={typeof next === "string" ? next : ""} />
            <Labeled label="Email address">
              <input name="email" type="email" required autoComplete="username" className={control} />
            </Labeled>
            <Labeled label="Password">
              <input name="password" type="password" required autoComplete="current-password" className={control} />
            </Labeled>
          </ActionForm>
          <p className="mt-8 text-sm leading-normal text-slate">Forgot your password, or don’t have an account? Ask a club officer for a sign-in link.</p>
          <p className="mt-3 text-sm">
            <TextLink href="https://my.rotary.org">Looking for My Rotary?</TextLink>
          </p>
        </div>
      </div>
    </>
  );
}
