import { AddPerson, People } from "@/components/admin/people";
import { PageHead } from "@/components/admin/head";
import { AdminShell, clubTabs, Panel } from "@/components/admin/shell";
import { cleanAccess, requireOwner } from "@/server/auth";
import { db } from "@/server/db";

const when = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" });

export default async function PeoplePage({ searchParams }: { searchParams: Promise<{ add?: string }> }) {
  const { add } = await searchParams;
  const user = await requireOwner();
  const people = await db()`select id, name, email, owner, active, access, password is not null as joined, last_seen from club.users order by owner desc, name`;
  return (
    <AdminShell user={user} place="people">
      <PageHead title="Club" tabs={clubTabs(user, "/admin/people")} action={<AddPerson start={add === "1"} />}>
        <p className="text-sm text-slate">People who can sign in. Choose one to change what they can do. Officers shown on the website are under Officers.</p>
      </PageHead>
      <Panel>
        <People
          people={people.map((person) => ({
            id: person.id,
            name: person.name,
            email: person.email,
            owner: person.owner,
            active: person.active,
            joined: person.joined,
            access: cleanAccess(person.access),
            status: !person.active ? "Paused" : !person.joined ? "Waiting for them to join" : person.last_seen ? `Last here ${when.format(person.last_seen)}` : "Hasn’t signed in yet",
            isYou: person.id === user.id,
          }))}
        />
      </Panel>
    </AdminShell>
  );
}
