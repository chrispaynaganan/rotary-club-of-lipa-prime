"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import type { Result } from "@/server/actions";
import { buttonClass } from "./ui";

export const control = "squircle block min-h-11 w-full rounded-xl border border-black/60 bg-white px-4 py-2.5 font-serif text-base text-black placeholder:text-slate disabled:bg-black/5";

export function Labeled({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block font-sans text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-slate">{hint}</span>}
    </label>
  );
}

function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [address, setAddress] = useState(path);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setAddress(location.origin + path));
    return () => cancelAnimationFrame(frame);
  }, [path]);
  return (
    <span className="mt-3 flex gap-2.5">
      <input ref={input} readOnly aria-label="Private link" value={address} onFocus={(event) => event.target.select()} className={`${control} min-w-0 flex-1 text-sm`} />
      <button
        type="button"
        className={buttonClass("line")}
        onClick={() =>
          navigator.clipboard.writeText(address).then(
            () => setCopied(true),
            () => input.current?.select(),
          )
        }
      >
        {copied ? "Copied" : "Copy link"}
      </button>
    </span>
  );
}

export function Message({ result }: { result: Result }) {
  return (
    <div role="status" className="empty:hidden">
      {(result.error || result.done) && (
        <div className={`squircle rounded-xl border px-4 py-3 text-sm leading-normal ${result.error ? "border-red-800 bg-red-50 text-red-900" : "border-green-800 bg-green-50 text-green-950"}`}>
          {result.error ?? result.done}
          {result.link && <CopyLink path={result.link} />}
        </div>
      )}
    </div>
  );
}

/** A form that runs on the server and shows its answer. What was typed stays in place if something is wrong. */
export function ActionForm({
  action,
  button,
  children,
  className = "grid gap-5",
  variant = "gold",
  disabled,
}: {
  action: (state: Result, form: FormData) => Promise<Result>;
  button: string;
  children?: ReactNode;
  className?: string;
  variant?: "gold" | "line";
  disabled?: boolean;
}) {
  const [result, run, busy] = useActionState(action, {});
  return (
    // React clears a form after its action runs. Stopping the reset keeps what was typed.
    <form className={className} action={run} onReset={(event) => event.preventDefault()}>
      {children}
      <Message result={result} />
      {!disabled && (
        <div>
          <button type="submit" disabled={busy} className={`${buttonClass(variant)} disabled:opacity-60`}>
            {busy ? "Working" : button}
          </button>
        </div>
      )}
    </form>
  );
}
