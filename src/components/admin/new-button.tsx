"use client";

import { useRef } from "react";
import type { PageKind } from "@/content/sections";
import { NewPage } from "../editor/new-page";
import { buttonClass } from "../ui";

export function NewButton({ kind, label }: { kind: PageKind; label: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={buttonClass()}>
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-label={label}
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
        className="popup squircle m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-white shadow-panel"
      >
        <div className="p-6">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">Add to the website</h2>
          <NewPage kind={kind} onCancel={() => dialog.current?.close()} />
        </div>
      </dialog>
    </>
  );
}
