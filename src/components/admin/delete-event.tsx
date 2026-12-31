"use client";

import { deleteEvent } from "@/server/actions";
import { buttonClass } from "../ui";

export function DeleteEvent({ id, title }: { id: string; title: string }) {
  return (
    <form action={deleteEvent} onSubmit={(event) => !confirm(`Delete “${title}”, with its agenda and minutes? This can’t be undone.`) && event.preventDefault()} className="mt-10 border-t border-hairline pt-6">
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={buttonClass("line")}>
        Delete this event
      </button>
    </form>
  );
}
