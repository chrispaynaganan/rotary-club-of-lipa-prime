import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const base = "squircle inline-flex min-h-11 items-center justify-center rounded-xl border px-5 text-center font-sans text-sm font-medium transition duration-150 ease-out-strong active:scale-97";

const styles = {
  gold: "border-action bg-action text-action-ink hover:border-action-deep hover:bg-action-deep",
  line: "border-ink text-ink hover:bg-ink/8",
  text: "border-transparent px-0 text-ink underline decoration-ink/35 underline-offset-4 hover:decoration-ink",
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
    <SmartLink href={href} className="-my-3 inline-block py-3 font-sans text-sm font-medium underline decoration-ink/35 underline-offset-4 transition-colors hover:decoration-ink">
      {children}
    </SmartLink>
  );
}

export const wrap = "mx-auto w-full max-w-378 px-5 md:px-10 xl:px-15";

/** For the member and sign-in pages, which the editor doesn't change. */
export function Section({ flush, children }: { /** Drops the top padding when the section above is also light. */ flush?: boolean; children: ReactNode }) {
  return (
    <section className={`${flush ? "" : "pt-18 lg:pt-27"} pb-18 lg:pb-27`}>
      <div className={wrap}>{children}</div>
    </section>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="max-w-160 font-sans text-section font-semibold">{children}</h2>;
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
