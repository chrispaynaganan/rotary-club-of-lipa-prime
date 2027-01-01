"use client";

import { useState } from "react";
import type { PageKind } from "@/content/sections";
import { NewPage } from "../editor/new-page";
import { buttonClass } from "../ui";
import { SidePanel } from "./side-panel";

export function NewButton({ kind, label, start }: { kind: PageKind; label: string; start: boolean }) {
  const [open, setOpen] = useState(start);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClass()}>
        {label}
      </button>
      <SidePanel open={open} onClose={() => setOpen(false)} title={label} text="Give it a title. You write the rest on the page itself.">
        <div className="overflow-y-auto px-6 pt-1 pb-6">{open && <NewPage kind={kind} only />}</div>
      </SidePanel>
    </>
  );
}
