"use client";

import Image from "next/image";
import { useState } from "react";
import type { Content } from "@/content/defaults";
import { longDate } from "@/lib/dates";
import { wrap } from "./ui";

export function HomeHero({ headline, text, slides: all }: { headline: string; text: string; slides: Content["home"]["slides"] }) {
  const slides = all.filter((item) => item.photo.src);
  const [active, setActive] = useState(0);
  const slide = slides[active] ?? slides[0];

  return (
    <section className="on-dark relative isolate -mt-17 overflow-hidden bg-navy text-white lg:-mt-20">
      {slides.map((item, i) => (
        <Image
          key={item.title}
          src={item.photo.src}
          alt={i === active ? item.photo.alt : ""}
          aria-hidden={i !== active}
          fill
          preload={i === 0}
          loading={i === 0 ? undefined : "lazy"}
          sizes="100vw"
          style={{ objectPosition: `50% ${item.photo.focus}%` }}
          className={`-z-20 object-cover transition-opacity duration-500 ease-out ${i === active ? "opacity-100" : "opacity-0"}`}
        />
      ))}
      <div className="photo-shade absolute inset-0 -z-10" />

      <div className={`${wrap} flex min-h-165 flex-col justify-end gap-14 pt-32 pb-6 lg:min-h-193 short:min-h-0`}>
        <div>
          <h1 className="font-sans text-home font-semibold whitespace-pre-line">
            {headline}
          </h1>
          <p className="mt-6 max-w-170 leading-normal">{text}</p>
        </div>

        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          {slide && (
          <div aria-live="polite" className="min-h-22 max-w-90 border-l border-white/40 pl-2.5">
            <h2>{slide.title}</h2>
            <p className="mt-1.5 text-sm text-white/85">{slide.text}</p>
            {slide.date && <p className="mt-1.5 text-xs text-white/75">{longDate(slide.date)}</p>}
          </div>
          )}

          <div role="group" aria-label="Choose a photo" className="flex gap-3">
            {slides.map((item, i) => (
              <button
                key={item.title}
                type="button"
                aria-label={`Show ${item.title}`}
                aria-pressed={i === active}
                onClick={() => setActive(i)}
                className="relative aspect-37/22 min-w-0 flex-1 outline-offset-2 outline-gold transition duration-150 ease-out-strong active:scale-97 aria-pressed:outline-2 md:w-37 md:flex-none"
              >
                <Image src={item.photo.src} alt="" fill sizes="160px" className="object-cover" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
