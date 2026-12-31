import type { Metadata } from "next";
import { ActionForm, control, Labeled } from "@/components/action-form";
import { ClubCalendar } from "@/components/calendar";
import { PageHero } from "@/components/page-hero";
import { ButtonLink, buttonClass, Section, SectionTitle, Split, wrap } from "@/components/ui";
import { ageGroups, genders, isStaff } from "@/lib/access";
import { fullDate, today } from "@/lib/dates";
import { changePassword, saveProfile, signOut } from "@/server/actions";
import { requireUser } from "@/server/auth";
import { calendarInfo } from "@/server/calendar-info";
import { db } from "@/server/db";

export const metadata: Metadata = { title: "Member Area" };

export default async function Members() {
  const user = await requireUser();
  const minutes = await db()`select id, date::text, title, minutes from club.events where published and minutes <> '' and date <= ${today()} order by date desc limit 24`;
  const choice = (name: string, value: string, options: string[]) => (
    <select name={name} defaultValue={value} className={control}>
      <option value="">Prefer not to say</option>
      {options.map((option) => (
        <option key={option}>{option}</option>
      ))}
    </select>
  );

  return (
    <>
      <PageHero title={`Hello, ${user.name.split(" ")[0]}`} intro="Meeting topics, minutes, and your own details.">
        {isStaff(user) && <ButtonLink href="/admin">Manage the website</ButtonLink>}
        <form action={signOut}>
          <button type="submit" className={buttonClass("line")}>
            Sign out
          </button>
        </form>
      </PageHero>

      <div className={`${wrap} pb-18 lg:pb-27`}>
        <h2 className="sr-only">Club calendar</h2>
        <ClubCalendar {...await calendarInfo()} />
      </div>

      <Section flush>
        <SectionTitle>Meeting minutes</SectionTitle>
        <div className="mt-8 border-b border-hairline">
          {minutes.length === 0 && <p className="border-t border-hairline py-6">No minutes have been posted yet.</p>}
          {minutes.map((row) => (
            <details key={row.id} className="group border-t border-hairline">
              <summary className="flex min-h-16 cursor-pointer flex-wrap items-center justify-between gap-x-8 gap-y-1 py-4">
                <span className="font-sans text-xl font-medium tracking-tight group-hover:underline">{row.title}</span>
                <span className="text-sm text-slate">{fullDate(row.date)}</span>
              </summary>
              <p className="max-w-prose pb-8 leading-normal whitespace-pre-line">{row.minutes}</p>
            </details>
          ))}
        </div>
      </Section>

      <Section flush>
        <Split
          left={
            <>
              <SectionTitle>Your details</SectionTitle>
              <p className="max-w-130 leading-normal">Only your name is needed. The rest is optional and helps the club understand who its members are. It appears in reports only as totals, and only once five or more members have answered.</p>
            </>
          }
        >
          <ActionForm action={saveProfile} button="Save my details" className="grid gap-5 sm:grid-cols-2 [&>:nth-last-child(-n+2)]:sm:col-span-2">
            <Labeled label="Name">
              <input name="name" required defaultValue={user.name} autoComplete="name" className={control} />
            </Labeled>
            <Labeled label="Email address">
              <input readOnly value={user.email} className={control} />
            </Labeled>
            <Labeled label="Age group">{choice("age_group", user.age_group, ageGroups)}</Labeled>
            <Labeled label="Gender">{choice("gender", user.gender, genders)}</Labeled>
            <Labeled label="Profession">
              <input name="profession" defaultValue={user.profession} className={control} />
            </Labeled>
            <Labeled label="City or town">
              <input name="town" defaultValue={user.town} className={control} />
            </Labeled>
          </ActionForm>
        </Split>
      </Section>

      <Section flush>
        <Split left={<SectionTitle>Change your password</SectionTitle>}>
          <ActionForm action={changePassword} button="Change password">
            <Labeled label="Current password">
              <input name="current" type="password" required autoComplete="current-password" className={control} />
            </Labeled>
            <Labeled label="New password" hint="At least 10 characters.">
              <input name="password" type="password" required minLength={10} autoComplete="new-password" className={control} />
            </Labeled>
          </ActionForm>
        </Split>
      </Section>
    </>
  );
}
