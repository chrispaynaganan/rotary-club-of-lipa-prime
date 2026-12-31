import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const base =
  "squircle inline-flex min-h-11 items-center justify-center rounded-xl border px-5 text-center font-sans text-sm font-medium transition duration-150 ease-out-strong active:scale-97";

const styles = {
  gold: "border-gold bg-gold text-black hover:border-gold-deep hover:bg-gold-deep",
  line: "border-black text-black hover:bg-black/6",
  light: "border-white/80 text-white hover:bg-white/12",
};

export function buttonClass(variant: keyof typeof styles = "gold") {
  return `${base} ${styles[variant]}`;
}

/** Next.js link for pages, plain anchor for other sites and email. */
export function SmartLink({ href, ...props }: ComponentProps<"a"> & { href: string }) {
  return /^(https?:|mailto:|tel:)/.test(href) ? <a href={href} {...props} /> : <Link href={href} {...props} />;
}

export function ButtonLink({ variant, href, children }: { variant?: keyof typeof styles; href: string; children: ReactNode }) {
  return (
    <SmartLink href={href} className={buttonClass(variant)}>
      {children}
    </SmartLink>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <SmartLink href={href} className="-my-3 inline-block py-3 font-sans text-sm font-medium underline decoration-black/35 underline-offset-4 transition-colors hover:decoration-black">
      {children}
    </SmartLink>
  );
}

export const wrap = "mx-auto w-full max-w-378 px-5 md:px-10 xl:px-15";

export function Section({ id, navy, flush, children }: { id?: string; navy?: boolean; /** Drops the top padding when the section above is also light. */ flush?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={`${navy ? "on-dark bg-navy text-white" : ""} ${flush ? "" : "pt-18 lg:pt-27"} pb-18 lg:pb-27`}>
      <div className={wrap}>{children}</div>
    </section>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="max-w-160 font-sans text-section font-semibold">{children}</h2>;
}

export function ItemTitle({ children, as: Tag = "h3" }: { children: ReactNode; as?: "h3" | "p" }) {
  return <Tag className="font-sans text-xl font-medium tracking-tight">{children}</Tag>;
}

/** Heading on the left, supporting text and a button on the right. */
export function Heading({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_32.25rem] lg:gap-8">
      <SectionTitle>{title}</SectionTitle>
      <div className="flex flex-col items-start gap-6">
        <p className="leading-normal">{text}</p>
        {children}
      </div>
    </div>
  );
}

/** Rows split by hairlines: a label, its description and an optional last column. */
export function Rows({ items, navy, narrow }: { items: { title: string; text: ReactNode; end?: ReactNode }[]; navy?: boolean; narrow?: boolean }) {
  return (
    <ul>
      {items.map((item) => (
        <li
          key={item.title}
          className={`grid items-baseline gap-x-8 gap-y-2 border-t py-6 ${navy ? "border-white/25" : "border-hairline"} ${narrow ? "sm:grid-cols-[10.5rem_1fr]" : "md:grid-cols-[14rem_1fr_auto] xl:grid-cols-[25.5rem_1fr_auto]"}`}
        >
          <h3 className={`font-sans font-medium tracking-tight ${narrow ? "text-base" : "text-xl"} ${navy ? "text-gold" : ""}`}>{item.title}</h3>
          <div className={`leading-normal ${navy ? "" : "text-slate"}`}>{item.text}</div>
          {item.end}
        </li>
      ))}
    </ul>
  );
}

/** Text from the editor: a blank line starts a new paragraph. */
export function Paragraphs({ text, className = "space-y-6 text-lg leading-relaxed" }: { text: string; className?: string }) {
  return (
    <div className={className}>
      {text
        .split(/\n\s*\n/)
        .filter((part) => part.trim())
        .map((part, i) => (
          <p key={i} className="whitespace-pre-line">
            {part.trim()}
          </p>
        ))}
    </div>
  );
}

/** Two columns: a heading side and a wider content side. */
export function Split({ left, children }: { left: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-12 lg:grid-cols-[32fr_35fr] lg:gap-15">
      <div className="flex flex-col items-start gap-7">{left}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
