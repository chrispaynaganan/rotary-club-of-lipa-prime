"use client";

import { Icon, IconButton, panel } from "./kit";

export const steps = [
  { key: "words", text: "Double-click any words and type" },
  { key: "section", text: "Add a section to the page" },
  { key: "phone", text: "See how it looks on a phone" },
  { key: "publish", text: "Press Publish when you’re happy" },
] as const;
export type Step = (typeof steps)[number]["key"];

/** A short list for the first visit. Each line ticks itself once it has been done. */
export function Guide({ done, onClose }: { done: Step[]; onClose: () => void }) {
  const all = done.length === steps.length;
  return (
    <section aria-label="First steps" className={`${panel} rise w-full p-4`}>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{all ? "That’s all there is to it." : "New here? Try these"}</h2>
        <IconButton icon="close" label="Hide this list" className="-my-2 -mr-2" onClick={onClose} />
      </div>
      <ol className="mt-2 grid gap-2">
        {steps.map((step) => {
          const ticked = done.includes(step.key);
          return (
            <li key={step.key} className={`flex items-center gap-2.5 ${ticked ? "text-slate" : ""}`}>
              <span className={`grid size-5 shrink-0 place-items-center rounded-full transition-colors ${ticked ? "bg-azure text-white" : "border border-black/25"}`}>
                {ticked && <Icon name="check" className="size-3" />}
              </span>
              {step.text}
              {ticked && <span className="sr-only">, done</span>}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-slate">You can’t break anything. Visitors only see it after you publish, and Undo takes back every step.</p>
    </section>
  );
}
