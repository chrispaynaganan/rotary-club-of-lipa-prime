import { ActionForm, control, Labeled } from "@/components/action-form";
import { PersonRow } from "@/components/admin/person-row";
import { AdminShell } from "@/components/admin/shell";
import { areas, levelNames, levelsFor } from "@/lib/access";
import { addUser } from "@/server/actions";
import { cleanAccess, requireOwner } from "@/server/auth";
import { db } from "@/server/db";

const when = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" });

export default async function People() {
  const user = await requireOwner();
  const people = await db()`select id, name, email, owner, active, access, password is not null as joined, last_seen from club.users order by owner desc, name`;
  return (
    <AdminShell user={user} title="People" intro="Add club members and choose what each person can do. Only owners can see this page.">
      <section className="border-t border-hairline pt-7">
        <h2 className="font-sans text-xl font-medium tracking-tight">Add someone</h2>
        <p className="mt-2 mb-6 max-w-prose leading-normal text-slate">With no access to the areas below, a person can still sign in as a member to read minutes and update their own details.</p>
        <ActionForm action={addUser} button="Add and get their sign-in link">
          <div className="grid gap-5 md:grid-cols-2">
            <Labeled label="Name">
              <input name="name" required autoComplete="off" className={control} />
            </Labeled>
            <Labeled label="Email address">
              <input name="email" type="email" required autoComplete="off" className={control} />
            </Labeled>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {areas.map((area) => (
              <Labeled key={area.key} label={area.name}>
                <select name={area.key} defaultValue="none" className={control}>
                  {levelsFor(area.key).map((level) => (
                    <option key={level} value={level}>
                      {levelNames[level]}
                    </option>
                  ))}
                </select>
              </Labeled>
            ))}
          </div>
        </ActionForm>
      </section>

      <section className="mt-14">
        <h2 className="font-sans text-xl font-medium tracking-tight">Everyone with an account</h2>
        <ul className="mt-4 border-b border-hairline">
          {people.map((person) => (
            <PersonRow
              key={person.id}
              person={{
                id: person.id,
                name: person.name,
                email: person.email,
                owner: person.owner,
                active: person.active,
                access: cleanAccess(person.access),
                status: !person.active ? "Switched off" : !person.joined ? "Hasn’t chosen a password yet" : person.last_seen ? `Last seen ${when.format(person.last_seen)}` : "Hasn’t signed in yet",
                isYou: person.id === user.id,
              }}
            />
          ))}
        </ul>
      </section>
    </AdminShell>
  );
}
