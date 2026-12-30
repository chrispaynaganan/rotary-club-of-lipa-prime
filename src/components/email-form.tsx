"use client";

import { useId, useState, type FormEvent } from "react";
import { club } from "@/data/club";
import { buttonClass } from "./ui";

export type Field = { name: string; label: string; type?: "text" | "email" | "number" | "textarea" | "select"; options?: { id: string; label: string }[]; value?: string; optional?: boolean; autoComplete?: string };

const control = "squircle block min-h-11 w-full rounded-xl border border-black bg-transparent px-4 py-2.5 text-base placeholder:text-slate";

/**
 * Writes the visitor's answers into an email to the club and opens it in their own email app.
 * The site stores nothing. To collect answers another way, replace the body of `submit`.
 */
export function EmailForm({ subject, fields, button, inline }: { subject: string; fields: Field[]; button: string; inline?: boolean }) {
  const id = useId();
  const [sent, setSent] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const lines = fields.map((field) => `${field.label}: ${data.get(field.name) || "-"}`);
    window.location.href = `mailto:${club.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\r\n"))}`;
    setSent(true);
  }

  return (
    <form onSubmit={submit} className={inline ? "flex flex-wrap gap-3" : "grid gap-5 sm:grid-cols-2"}>
      {fields.map((field) => {
        const props = { id: `${id}-${field.name}`, name: field.name, required: !field.optional, autoComplete: field.autoComplete, className: control };
        return (
          <div key={field.name} className={inline ? "min-w-48 flex-1" : field.type === "textarea" || field.type === "select" ? "sm:col-span-2" : ""}>
            <label htmlFor={props.id} className={inline ? "sr-only" : "mb-2 block font-sans text-sm font-medium"}>
              {field.label}
              {field.optional && " (optional)"}
            </label>
            {field.type === "textarea" ? (
              <textarea {...props} rows={5} />
            ) : field.type === "select" ? (
              <select {...props} defaultValue={field.value ?? ""}>
                <option value="" disabled>
                  Choose one
                </option>
                {field.options?.map((option) => (
                  <option key={option.id}>{option.label}</option>
                ))}
              </select>
            ) : (
              <input {...props} type={field.type ?? "text"} min={field.type === "number" ? 1 : undefined} defaultValue={field.value} placeholder={inline ? field.label : undefined} />
            )}
          </div>
        );
      })}
      <div className={inline ? "" : "sm:col-span-2"}>
        <button type="submit" className={buttonClass()}>
          {button}
        </button>
      </div>
      <p role="status" className={`text-sm leading-normal text-slate ${inline ? "basis-full" : "sm:col-span-2"}`}>
        {sent ? (
          <>
            Your email app should now be open with the message ready. Press send there to finish. If nothing opened, write to{" "}
            <a href={`mailto:${club.email}`} className="text-black underline underline-offset-2">
              {club.email}
            </a>
            .
          </>
        ) : (
          "This opens a ready-to-send message in your email app."
        )}
      </p>
    </form>
  );
}
