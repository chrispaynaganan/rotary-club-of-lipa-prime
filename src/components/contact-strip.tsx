import type { Content } from "@/content/defaults";
import { EmailForm } from "./email-form";
import { SmartLink, wrap } from "./ui";

/** Closes every page, above the footer. */
export function ContactStrip({ contact, settings }: Pick<Content, "contact" | "settings">) {
  return (
    <section className="border-t border-hairline py-12 lg:py-10">
      <div className={`${wrap} grid gap-14 lg:grid-cols-2 lg:gap-24`}>
        <div>
          <h2 className="font-sans text-xl font-medium tracking-tight">{contact.stripTitle}</h2>
          <p className="mt-3 max-w-125 text-sm leading-normal">{contact.stripText}</p>
          <ul className="mt-7 grid gap-6 sm:grid-cols-3">
            {contact.stripLinks.map((link) => (
              <li key={link.title}>
                <SmartLink href={link.href} className="group block">
                  <span className="flex items-center gap-2 font-sans text-sm font-medium">
                    {link.title}
                    <svg aria-hidden viewBox="0 0 12 12" fill="none" className="size-2.5 transition-transform duration-200 ease-out-strong group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <path d="M2.8.75h8.45V9.2M11.1.9.75 11.25" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span className="mt-2 block text-sm leading-snug text-slate">{link.text}</span>
                </SmartLink>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-sans text-base font-medium">{contact.subscribeTitle}</h2>
          <p className="mt-2.5 mb-5 max-w-110 text-sm leading-normal">{contact.subscribeText}</p>
          <EmailForm
            inline
            to={settings.email}
            subject="Please add me to club updates"
            button="Subscribe to updates"
            fields={[
              { name: "name", label: "First name", autoComplete: "given-name" },
              { name: "email", label: "Email address", type: "email", autoComplete: "email" },
            ]}
          />
        </div>
      </div>
    </section>
  );
}
