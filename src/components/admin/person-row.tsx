"use client";

import { useActionState, useState } from "react";
import { areas, levelNames, levelsFor, type Access } from "@/lib/access";
import { updateUser } from "@/server/actions";
import { control, Labeled, Message } from "../action-form";
import { buttonClass } from "../ui";

type Person = { id: string; name: string; email: string; owner: boolean; active: boolean; access: Access; status: string; isYou: boolean };

export function PersonRow({ person }: { person: Person }) {
  const [open, setOpen] = useState(false);
  const [owner, setOwner] = useState(person.owner);
  const [result, run, busy] = useActionState(updateUser, {});
  const summary = person.owner
    ? "Owner"
    : areas
        .filter((area) => person.access[area.key] !== "none")
        .map((area) => `${area.name}: ${levelNames[person.access[area.key]].toLowerCase()}`)
        .join(". ") || "Member";

  return (
    <li className="border-t border-hairline">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="group grid w-full gap-x-8 gap-y-1 py-4 text-left md:grid-cols-[1.2fr_1.4fr_auto] md:items-baseline">
        <span>
          <span className="font-sans text-lg font-medium tracking-tight underline-offset-4 group-hover:underline">
            {person.name}
            {person.isYou && " (you)"}
          </span>
          <span className="block text-sm break-all text-slate">{person.email}</span>
        </span>
        <span className="text-sm leading-normal">{summary}</span>
        <span className="text-sm text-slate">{person.status}</span>
      </button>
      {open && (
        <form action={run} onReset={(event) => event.preventDefault()} className="grid gap-5 pt-2 pb-8">
          <input type="hidden" name="id" value={person.id} />
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" name="owner" checked={owner} onChange={(event) => setOwner(event.target.checked)} className="size-5 accent-black" />
            Owner: full access to everything, including people
          </label>
          <div className="grid gap-5 md:grid-cols-3">
            {areas.map((area) => (
              <Labeled key={area.key} label={area.name}>
                <select name={area.key} defaultValue={person.access[area.key]} disabled={owner} className={control}>
                  {levelsFor(area.key).map((level) => (
                    <option key={level} value={level}>
                      {levelNames[level]}
                    </option>
                  ))}
                </select>
              </Labeled>
            ))}
          </div>
          <Message result={result} />
          <div className="flex flex-wrap gap-2.5">
            <button type="submit" name="what" value="access" disabled={busy} className={buttonClass()}>
              Save access
            </button>
            <button type="submit" name="what" value="link" disabled={busy} className={buttonClass("line")}>
              New sign-in link
            </button>
            <button type="submit" name="what" value={person.active ? "off" : "on"} disabled={busy} className={buttonClass("line")}>
              {person.active ? "Switch account off" : "Switch account on"}
            </button>
            <button type="submit" name="what" value="remove" disabled={busy} onClick={(event) => !confirm(`Remove ${person.name}’s account and details? This can’t be undone.`) && event.preventDefault()} className={buttonClass("line")}>
              Remove
            </button>
          </div>
        </form>
      )}
    </li>
  );
}
