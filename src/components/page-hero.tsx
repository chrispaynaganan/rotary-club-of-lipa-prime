import Image from "next/image";
import type { ReactNode } from "react";
import type { Photo } from "@/content/defaults";
import { wrap } from "./ui";

type Props = { title: string; intro: string; photo?: Photo; children?: ReactNode };

/** Inner page opening: over a club photo when there is one, plain otherwise. */
export function PageHero({ title, intro, photo, children }: Props) {
  const text = (
    <>
      <h1 className="max-w-220 font-sans text-title font-semibold">{title}</h1>
      <p className="mt-6 max-w-150 text-lg leading-normal">{intro}</p>
      {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
    </>
  );

  if (!photo?.src) return <section className={`${wrap} pt-18 pb-12 lg:pt-28 lg:pb-16`}>{text}</section>;

  return (
    <section className="on-dark relative isolate -mt-17 overflow-hidden bg-navy text-white lg:-mt-20">
      <Image src={photo.src} alt="" fill preload sizes="100vw" style={{ objectPosition: `50% ${photo.focus}%` }} className="-z-20 object-cover" />
      <div className="photo-shade absolute inset-0 -z-10" />
      <div className={`${wrap} flex min-h-130 flex-col justify-end pt-36 pb-10 lg:min-h-150 lg:pb-14 short:min-h-0`}>{text}</div>
    </section>
  );
}
