import Image from "next/image";
import type { ReactNode } from "react";
import type { photos } from "@/data/content";
import { wrap } from "./ui";

type Props = { title: string; intro: string; photo?: (typeof photos)[keyof typeof photos]; position?: string; children?: ReactNode };

/** Inner page opening: over a club photo when there is one, plain otherwise. */
export function PageHero({ title, intro, photo, position = "object-center", children }: Props) {
  const text = (
    <>
      <h1 className="max-w-220 font-sans text-title font-semibold">{title}</h1>
      <p className="mt-6 max-w-150 text-lg leading-normal">{intro}</p>
      {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
    </>
  );

  if (!photo) return <section className={`${wrap} pt-18 pb-12 lg:pt-28 lg:pb-16`}>{text}</section>;

  return (
    <section className="on-dark relative isolate -mt-17 overflow-hidden bg-navy text-white lg:-mt-20">
      <Image src={photo.src} alt="" fill preload sizes="100vw" className={`-z-20 object-cover ${position}`} />
      <div className="photo-shade absolute inset-0 -z-10" />
      <div className={`${wrap} flex min-h-130 flex-col justify-end pt-36 pb-10 lg:min-h-150 lg:pb-14 short:min-h-0`}>{text}</div>
    </section>
  );
}
