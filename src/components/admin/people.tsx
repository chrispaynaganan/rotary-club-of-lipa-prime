"use client";

import { useActionState, useState } from "react";
import { areas, levelNames, levelsFor, roleName, roleOf, roles, type Access } from "@/lib/access";
import { addUser, updateUser, type Result } from "@/server/actions";
import { control, CopyLink, Labeled, Message } from "../action-form";
import { Icon } from "../editor/kit";
import { buttonClass } from "../ui";
import { PanelBody, SidePanel } from "./side-panel";

/** One question with plain answers. The exact settings are there for anyone who needs them. */
function RolePicker({ owner = false, access = roles[0].access, canOwn }: { owner?: boolean; access?: Access; canOwn?: boolean }) {
  const [role, setRole] = useState(roleOf(owner, access));
  const list = [
    ...roles,
    ...(canOwn ? [{ key: "owner", name: "Owner", about: "Everything, including adding and removing people.", access }] : []),
    { key: "custom", name: "Something else", about: "Choose each permission yourself.", access },
  ];
  const picked = list.find((item) => item.key === role)!;
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">What will they do?</legend>
      <div className="squircle divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline">
        {list.map((item) => (
          <label key={item.key} className="flex min-h-14 cursor-pointer items-start gap-3 px-4 py-3 transition-colors hover:bg-black/3 has-checked:bg-azure/7">
            <input type="radio" name="role" value={item.key} checked={role === item.key} onChange={() => setRole(item.key)} className="mt-0.5 size-4.5 shrink-0 accent-azure" />
            <span>
              <span className="block text-sm font-medium">{item.name}</span>
              <span className="block text-sm text-slate">{item.about}</span>
            </span>
          </label>
        ))}
      </div>
      {role === "owner" && <input type="hidden" name="owner" value="on" />}
      {role === "custom" ? (
        <div className="mt-4 grid gap-4">
          {areas.map((area) => (
            <Labeled key={area.key} label={area.name}>
              <select name={area.key} defaultValue={access[area.key]} className={control}>
                {levelsFor(area.key).map((level) => (
                  <option key={level} value={level}>
                    {levelNames[level]}
                  </option>
                ))}
              </select>
            </Labeled>
          ))}
        </div>
      ) : (
        areas.map((area) => <input key={area.key} type="hidden" name={area.key} value={picked.access[area.key]} />)
      )}
    </fieldset>
  );
}

function AddForm({ onClose, onAgain }: { onClose: () => void; onAgain: () => void }) {
  const [result, run, busy] = useActionState(async (_: Result & { name: string }, form: FormData) => ({ ...(await addUser({}, form)), name: String(form.get("name")).trim() }), { name: "" } as Result & { name: string });
  if (result.link)
    return (
      <PanelBody
        footer={
          <>
            <button type="button" onClick={onClose} className={buttonClass()}>
              Done
            </button>
            <button type="button" onClick={onAgain} className={buttonClass("line")}>
              Add another person
            </button>
          </>
        }
      >
        <div className="pt-4">
          <span className="grid size-12 place-items-center rounded-full bg-green-100 text-green-900">
            <svg aria-hidden viewBox="0 0 16 16" fill="none" className="size-6">
              <path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <h3 className="mt-4 text-lg font-semibold tracking-tight">{result.name} is added. One step left.</h3>
          <p className="mt-1.5 leading-normal text-slate">Send them this private link by Messenger, text or email. They open it once and choose their own password. It stops working after 7 days.</p>
          <CopyLink path={result.link} />
        </div>
      </PanelBody>
    );
  return (
    <form action={run} onReset={(event) => event.preventDefault()} className="flex min-h-0 flex-1 flex-col">
      <PanelBody
        footer={
          <button type="submit" disabled={busy} className={`${buttonClass()} w-full`}>
            {busy ? "Adding" : "Add this person"}
          </button>
        }
      >
        <Labeled label="Name">
          <input name="name" required autoFocus autoComplete="off" placeholder="For example, Ana Reyes" className={control} />
        </Labeled>
        <Labeled label="Email address" hint="They will sign in with this.">
          <input name="email" type="email" required autoComplete="off" className={control} />
        </Labeled>
        <RolePicker />
        <Message result={result} />
      </PanelBody>
    </form>
  );
}

export function AddPerson({ start }: { start: boolean }) {
  const [open, setOpen] = useState(start);
  const [round, setRound] = useState(0);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setRound(round + 1);
          setOpen(true);
        }}
        className={buttonClass()}
      >
        Add someone
      </button>
      <SidePanel guard open={open} onClose={() => setOpen(false)} title="Add someone" text="They get a private link to choose their own password.">
        <AddForm key={round} onClose={() => setOpen(false)} onAgain={() => setRound(round + 1)} />
      </SidePanel>
    </>
  );
}

export type Person = { id: string; name: string; email: string; owner: boolean; active: boolean; joined: boolean; access: Access; status: string; isYou: boolean };

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .filter((_, i, all) => i === 0 || i === all.length - 1)
    .join("")
    .toUpperCase();

function Edit({ person, onClose }: { person: Person; onClose: () => void }) {
  const [result, run, busy] = useActionState(updateUser, {});
  const [removing, setRemoving] = useState(false);
  const row = "flex min-h-14 w-full items-center justify-between gap-4 px-4 py-2.5 text-left text-sm transition-colors hover:bg-black/3 disabled:opacity-50";
  return (
    <form action={run} onReset={(event) => event.preventDefault()} className="flex min-h-0 flex-1 flex-col">
      <PanelBody
        footer={
          <>
            <button type="submit" name="what" value="access" disabled={busy} className={buttonClass()}>
              {busy ? "Saving" : "Save"}
            </button>
            <button type="button" onClick={onClose} className={buttonClass("line")}>
              Close
            </button>
          </>
        }
      >
        <input type="hidden" name="id" value={person.id} />
        <Message result={result} />
        <RolePicker canOwn owner={person.owner} access={person.access} />
        <div>
          <h3 className="mb-2 text-sm font-medium">Their account</h3>
          <div className="squircle divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline">
            {person.active && (
              <button type="submit" name="what" value="link" disabled={busy} className={row}>
                <span>
                  <span className="block font-medium">{person.joined ? "They forgot their password" : "Get their sign-in link again"}</span>
                  <span className="block text-slate">Makes a new private link for you to send.</span>
                </span>
              </button>
            )}
            <button type="submit" name="what" value={person.active ? "off" : "on"} disabled={busy} className={row}>
              <span>
                <span className="block font-medium">{person.active ? "Pause this account" : "Turn this account back on"}</span>
                <span className="block text-slate">{person.active ? "They can’t sign in until you turn it back on. Nothing is deleted." : "They can sign in again with the same password."}</span>
              </span>
            </button>
            {removing ? (
              <div className="grid gap-3 bg-red-50 px-4 py-4 text-sm">
                <p>Remove {person.name} and their details for good? Pausing keeps them.</p>
                <div className="flex flex-wrap gap-2.5">
                  <button type="button" autoFocus onClick={() => setRemoving(false)} className={buttonClass("line")}>
                    Keep them
                  </button>
                  <button type="submit" name="what" value="remove" disabled={busy} className="squircle min-h-11 rounded-xl bg-red-800 px-5 text-sm font-medium text-white hover:bg-red-900">
                    Remove for good
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setRemoving(true)} className={`${row} text-red-800`}>
                Remove this person
              </button>
            )}
          </div>
        </div>
      </PanelBody>
    </form>
  );
}

/** Everyone with an account. Choosing a person opens the same kind of panel as adding one. */
export function People({ people }: { people: Person[] }) {
  const [id, setId] = useState("");
  const [open, setOpen] = useState(false);
  const person = people.find((item) => item.id === id);
  return (
    <>
      <ul className="-mx-3 -my-2">
        {people.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => {
                setId(item.id);
                setOpen(true);
              }}
              className="squircle group flex w-full items-center gap-4 rounded-xl px-3 py-3 text-left transition-colors hover:bg-black/4"
            >
              <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-medium ${item.active ? "bg-royal text-white" : "bg-black/10 text-slate"}`}>
                {initials(item.name)}
              </span>
              <span className="grid min-w-0 flex-1 gap-x-6 md:grid-cols-[1.4fr_1fr_1fr] md:items-center">
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {item.name}
                    {item.isYou && " (you)"}
                  </span>
                  <span className="block truncate text-sm text-slate">{item.email}</span>
                </span>
                <span className="text-sm">{roleName(item.owner, item.access)}</span>
                <span className={`text-sm ${item.active && !item.joined ? "text-gold-ink" : "text-slate"}`}>{item.status}</span>
              </span>
              <Icon name="right" className="size-4 text-slate" />
            </button>
          </li>
        ))}
      </ul>
      <SidePanel guard open={open && Boolean(person)} onClose={() => setOpen(false)} title={person?.name ?? ""} text={person?.email}>
        {person && <Edit key={person.id} person={person} onClose={() => setOpen(false)} />}
      </SidePanel>
    </>
  );
}
