"use client";

import { useState, type ReactNode } from "react";
import { Pick } from "./pick";

/** Several lists in the space of one. The dropdown says which is showing. */
export function By({ title, label, lists }: { title: string; label: string; lists: { name: string; body: ReactNode }[] }) {
  const [name, setName] = useState(lists[0].name);
  return (
    <section aria-label={title} className="squircle min-w-0 rounded-2xl bg-white p-5 shadow-sm shadow-navy/5">
      <div className="mb-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        <Pick label={label} value={name} options={lists.map((list) => ({ value: list.name, label: list.name }))} onChange={setName} />
      </div>
      <div className="max-h-80 overflow-y-auto">{lists.find((list) => list.name === name)!.body}</div>
    </section>
  );
}
