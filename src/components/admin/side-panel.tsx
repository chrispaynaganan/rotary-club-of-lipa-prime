"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "../editor/kit";
import { buttonClass } from "../ui";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  text?: string;
  children: ReactNode;
  /** Asks before closing when something was typed and not saved. */
  guard?: boolean;
};

/** Glides in from the right, or up from the bottom on a phone. The page stays where it was underneath. */
export function SidePanel({ open, onClose, title, text, children, guard }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState(false);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    const element = dialog.current!;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  function leave() {
    if (guard && typed && !asking) return setAsking(true);
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        leave();
      }}
      onClose={() => {
        setTyped(false);
        setAsking(false);
        if (open) onClose();
      }}
      onPointerDown={(event) => event.target === event.currentTarget && leave()}
      onInput={() => setTyped(true)}
      className="side-panel squircle fixed m-0 max-w-none overflow-hidden bg-white p-0 font-sans text-black shadow-panel"
    >
      <div className="flex h-full max-h-[inherit] flex-col">
        <header className="flex items-start justify-between gap-4 px-6 pt-5 pb-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
            {text && <p className="mt-1 text-sm text-slate">{text}</p>}
          </div>
          <button type="button" aria-label="Close" onClick={leave} className="squircle -mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-xl hover:bg-black/6">
            <Icon name="close" className="size-5" />
          </button>
        </header>
        {asking && (
          <div role="alertdialog" aria-label="Leave without saving?" className="flex flex-wrap items-center gap-3 border-y border-hairline bg-gold/12 px-6 py-3 text-sm">
            <p className="mr-auto">You typed something that isn’t saved.</p>
            <button type="button" autoFocus onClick={() => setAsking(false)} className={buttonClass()}>
              Keep editing
            </button>
            <button type="button" onClick={onClose} className={buttonClass("line")}>
              Leave anyway
            </button>
          </div>
        )}
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </dialog>
  );
}

/** The scrolling middle and the button row that always stays in reach. */
export function PanelBody({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <>
      <div className="grid min-h-0 flex-1 auto-rows-max grid-cols-1 gap-6 overflow-y-auto overscroll-contain px-6 pt-1 pb-8">{children}</div>
      {footer && <footer className="flex flex-wrap items-center gap-3 border-t border-hairline px-6 py-4">{footer}</footer>}
    </>
  );
}
