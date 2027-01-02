"use client";

import { useState, type CSSProperties, type PointerEvent } from "react";
import { fresh, kinds } from "@/content/sections";
import { SectionView, type Site } from "../sections";
import { IconButton, panel } from "./kit";

const groups = ["Openings", "Words", "Photos", "Lists", "From the club"] as const;
const samples = Object.fromEntries(
  Object.keys(kinds)
    .filter((type) => kinds[type].group)
    .map((type) => [type, { ...fresh(type), id: `sample-${type}` }]),
);

/** A small drawing of a section, made from the section itself. */
function Sample({ type, site }: { type: string; site: Site }) {
  return (
    <div aria-hidden inert className="squircle @container relative aspect-2/1 overflow-hidden rounded-lg bg-page shadow-sm ring-1 ring-black/10 transition-shadow group-hover/tile:shadow-md group-hover/tile:ring-azure">
      <div style={{ "--page": 1040 } as CSSProperties} className="as-website small-page absolute top-0 left-0 font-serif text-black">
        <SectionView section={samples[type]} site={site} path="/" />
      </div>
    </div>
  );
}

type Props = { site: Site; onAdd: (type: string) => void; onDrag: (type: string, x: number, y: number) => void; onDrop: (type: string) => void; onClose: () => void };

/** Every kind of section. Choose one to add it, or drag it to its place on the page. */
export function Library({ site, onAdd, onDrag, onDrop, onClose }: Props) {
  const [held, setHeld] = useState<{ type: string; x: number; y: number; away: boolean } | null>(null);

  function move(event: PointerEvent) {
    if (!held) return;
    const away = held.away || Math.hypot(event.clientX - held.x, event.clientY - held.y) > 6;
    if (!held.away && away) setHeld({ ...held, away });
    if (away) onDrag(held.type, event.clientX, event.clientY);
  }

  return (
    <div role="dialog" aria-label="Add a section" className={`${panel} rise flex max-h-full min-h-0 w-full flex-col md:w-136 ${held?.away ? "pointer-events-none opacity-30" : ""}`}>
      <div className="flex items-center justify-between py-2 pr-2 pl-4">
        <h2 className="text-sm font-semibold">Add a section</h2>
        <IconButton icon="close" label="Close" onClick={onClose} />
      </div>
      <div className="grid min-h-0 gap-5 overflow-y-auto overscroll-contain px-4 pb-5">
        {groups.map((group) => (
          <section key={group}>
            <h3 className="mb-2 text-slate">{group}</h3>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-4">
              {Object.keys(samples)
                .filter((type) => kinds[type].group === group)
                .map((type) => (
                  <li key={type} className="group/tile relative">
                    <Sample type={type} site={site} />
                    <span aria-hidden className="mt-2 block font-medium">
                      {kinds[type].name}
                    </span>
                    <span id={`about-${type}`} className="block text-slate">
                      {kinds[type].about}
                    </span>
                    <button
                      type="button"
                      aria-label={kinds[type].name}
                      aria-describedby={`about-${type}`}
                      className="absolute inset-0 touch-pan-y rounded-lg"
                      onPointerDown={(event) => {
                        if (event.button !== 0 || event.pointerType === "touch") return;
                        event.currentTarget.setPointerCapture(event.pointerId);
                        setHeld({ type, x: event.clientX, y: event.clientY, away: false });
                      }}
                      onPointerMove={move}
                      onPointerUp={() => {
                        if (held?.away) onDrop(type);
                      }}
                      onPointerCancel={() => setHeld(null)}
                      onClick={() => {
                        // A drag ends with a click as well, and that one has been dealt with.
                        if (!held?.away) onAdd(type);
                        setHeld(null);
                      }}
                    />
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
