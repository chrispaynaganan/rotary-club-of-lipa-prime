"use client";

import Image from "next/image";
import { useState, type CSSProperties, type ElementType, type ReactNode } from "react";
import type { Section } from "@/content/sections";
import { longDate } from "@/lib/dates";
import { Txt, type Edit } from "./text";
import { wrap } from "./ui";

/** Photos to switch between, behind the page's headline. */
export function HomeHero({ section, title, text, first, as: Heading, edit }: { section: Section; title: ReactNode; text: ReactNode; first?: boolean; as: ElementType; edit?: Edit }) {
  const slides = section.items.map((item, i) => ({ ...item, i })).filter((item) => item.photo.src);
  const [active, setActive] = useState(0);
  const slide = slides[active] ?? slides[0];
  const SlideTitle = Heading === "h1" ? "h2" : "h3";

  return (
    <div className={`on-dark tone-dark relative isolate overflow-hidden bg-navy text-white ${first ? "-mt-17 lg:-mt-20" : ""}`}>
      {slides.map((item, i) => (
        <Image
          key={item.i}
          src={item.photo.src}
          alt={item === slide ? item.photo.alt : ""}
          aria-hidden={item !== slide}
          fill
          preload={first && i === 0}
          loading={first && i === 0 ? undefined : "lazy"}
          sizes="100vw"
          style={{ objectPosition: `${item.photo.x ?? 50}% ${item.photo.focus}%` }}
          className={`-z-20 object-cover transition-opacity duration-500 ease-out ${item === slide ? "opacity-100" : "opacity-0"}`}
        />
      ))}
      <div data-at={edit && slide ? `items.${slide.i}.photo` : undefined} className="photo-shade absolute inset-0 -z-10" style={{ opacity: section.shade / 100 }} />

      <div className={`${wrap} opening-height flex flex-col justify-end gap-14 pt-32 pb-6`} style={{ "--height": section.height } as CSSProperties}>
        <div>
          {title}
          {text}
        </div>

        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          {slide && (slide.title || slide.text) && (
            <div aria-live="polite" className="min-h-22 max-w-90 border-l border-white/40 pl-2.5">
              <Txt edit={edit} at={`items.${slide.i}.title`} value={slide.title} as={SlideTitle} />
              <Txt edit={edit} at={`items.${slide.i}.text`} value={slide.text} className="mt-1.5 text-sm text-white/85" />
              {slide.date && <p className="mt-1.5 text-xs text-white/75">{longDate(slide.date)}</p>}
            </div>
          )}

          {slides.length > 1 && (
            <div role="group" aria-label="Choose a photo" className="flex gap-3">
              {slides.map((item, i) => (
                <button
                  key={item.i}
                  type="button"
                  aria-label={`Show ${item.title || `photo ${i + 1}`}`}
                  aria-pressed={item === slide}
                  data-slide={edit ? item.i : undefined}
                  onClick={() => setActive(i)}
                  className="relative aspect-37/22 min-w-0 flex-1 outline-offset-2 outline-gold transition duration-150 ease-out-strong active:scale-97 aria-pressed:outline-2 md:w-37 md:flex-none"
                >
                  <Image src={item.photo.src} alt="" fill sizes="160px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
