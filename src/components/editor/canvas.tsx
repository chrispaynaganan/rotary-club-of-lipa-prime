"use client";

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type Ref, type ReactNode } from "react";
import { kinds, limits, type Section } from "@/content/sections";
import { ContactStrip } from "../contact-strip";
import { Footer } from "../footer";
import { Header } from "../header";
import { mainSection, SectionView, type Site } from "../sections";
import { Frame } from "./frame";
import { Icon, type IconName } from "./kit";
import { devices, firstSpot, getIn, isText, nameOf, shared, type Chosen, type Device, type Draft } from "./state";

export type Typing = { frame: string; id: string; at: string } | null;
export type CanvasHandle = { zoomTo: (zoom: number) => void; zoomBy: (factor: number) => void; fit: () => void; show: (id: string) => void; spotAt: (x: number, y: number) => number | null };

type Props = {
  ref: Ref<CanvasHandle>;
  draft: Draft;
  site: Site;
  path: string;
  device: Device;
  chosen: Chosen;
  typing: Typing;
  canEdit: boolean;
  hand: boolean;
  /** Where a dragged section would land. */
  drop: number | null;
  /** Room taken by the panels on each side. */
  inset: { left: number; right: number };
  onZoom: (zoom: number) => void;
  onChoose: (chosen: Chosen) => void;
  onType: (typing: Typing) => void;
  onText: (id: string, at: string, value: string) => void;
  onSection: (id: string, change: Partial<Section>, tag: string) => void;
  onMove: (from: number, to: number) => void;
  onDrop: (drop: number | null) => void;
  onAdd: (index: number) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
  onPhoto: (id: string, at: string, file: File) => void;
  onKey: (event: KeyboardEvent) => void;
};

const MIN = 0.06;
const MAX = 2.5;
const GAP = 96;
const TOP = 84;

const shownOn = (device: Device) => devices.filter((item) => device === "all" || device === item.key);
const widthOf = (device: Device) => shownOn(device).reduce((sum, item) => sum + item.width + GAP, -GAP);

/** The drop position for a height inside a frame. */
function spotIn(body: HTMLElement, y: number, first: number) {
  const sections = [...body.querySelectorAll<HTMLElement>("[data-index]")];
  const below = sections.find((section) => {
    const box = section.getBoundingClientRect();
    return y < box.top + box.height / 2;
  });
  return Math.max(first, below ? Number(below.dataset.index) : sections.length);
}

function Tool({ icon, label, onClick, disabled }: { icon: IconName; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" tabIndex={-1} aria-label={label} title={label} disabled={disabled} onClick={onClick} className="grid size-7 place-items-center rounded-md hover:bg-white/20 disabled:opacity-40">
      <Icon name={icon} />
    </button>
  );
}

/** Drag up or down to change the space above or below a section. */
function SpaceHandle({ side, section, scale, onChange }: { side: "top" | "bottom"; section: Section; scale: number; onChange: (value: number) => void }) {
  const [from, setFrom] = useState<{ y: number; value: number } | null>(null);
  const value = section[side];
  return (
    <div
      data-ui=""
      title={`Space ${side === "top" ? "above" : "below"}: drag to change`}
      className={`absolute inset-x-0 z-30 cursor-ns-resize touch-none ${side === "top" ? "top-0" : "bottom-0"} ${from ? "bg-azure/20" : "hover:bg-azure/12"}`}
      style={{ height: `max(${value * scale}px, calc(10px / var(--z)))` }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        setFrom({ y: event.clientY, value });
      }}
      onPointerMove={(event) => {
        if (!from) return;
        const next = from.value + (event.clientY - from.y) / scale;
        onChange(Math.min(limits.top[1], Math.max(0, Math.round(next / 4) * 4)));
      }}
      onPointerUp={() => setFrom(null)}
      onPointerCancel={() => setFrom(null)}
    >
      <span className={`at-zoom absolute left-1/2 -ml-4 h-1 w-8 rounded-full bg-azure ${side === "top" ? "bottom-1 origin-bottom" : "top-1 origin-top"}`} />
      {from && <span className="at-zoom absolute top-1/2 left-1/2 ml-6 origin-left rounded-md bg-azure px-1.5 py-0.5 font-sans text-xs text-white">{value}</span>}
    </div>
  );
}

const Insert = () => <span aria-hidden data-ui="" className="pointer-events-none absolute inset-x-0 top-0 z-50 bg-azure" style={{ height: "calc(4px / var(--z))" }} />;

export function Canvas(props: Props) {
  const { ref, draft, site, path, device, chosen, typing, canEdit, hand, drop, inset } = props;
  const { page } = draft;
  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const frames = useRef(new Set<HTMLIFrameElement>());
  const view = useRef({ x: 0, y: 0, z: 0.5 });
  const [space, setSpace] = useState(false);
  const [ready, setReady] = useState(0);
  const shown = shownOn(device);
  const total = widthOf(device);
  const latest = useRef(props);
  useLayoutEffect(() => {
    latest.current = props;
  });

  const place = useCallback((x: number, y: number, z: number, smooth = false) => {
    view.current = { x, y, z };
    const element = world.current!;
    element.style.transition = smooth ? "transform 320ms var(--ease-drawer)" : "none";
    element.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
    element.style.setProperty("--z", String(z));
    for (const frame of frames.current) frame.contentDocument?.documentElement.style.setProperty("--z", String(z));
    latest.current.onZoom(z);
  }, []);

  const zoomAt = useCallback(
    (clientX: number, clientY: number, zoom: number, smooth = false) => {
      const box = stage.current!.getBoundingClientRect();
      const { x, y, z } = view.current;
      const next = Math.min(MAX, Math.max(MIN, zoom));
      const [px, py] = [clientX - box.left, clientY - box.top];
      place(px - ((px - x) / z) * next, py - ((py - y) / z) * next, next, smooth);
    },
    [place],
  );

  const middle = useCallback(() => {
    const box = stage.current!.getBoundingClientRect();
    return [box.left + inset.left + (box.width - inset.left - inset.right) / 2, box.top + box.height / 2] as const;
  }, [inset.left, inset.right]);

  const fit = useCallback(
    (smooth = false) => {
      const room = stage.current!.clientWidth - inset.left - inset.right;
      const margin = room > 600 ? 64 : 24;
      const z = Math.min(1, Math.max(MIN, (room - margin) / total));
      place(inset.left + (room - total * z) / 2, TOP, z, smooth);
    },
    [inset.left, inset.right, total, place],
  );

  // Refit when the screen sizes shown change, not each time a panel opens.
  const lastTotal = useRef(0);
  useLayoutEffect(() => {
    if (lastTotal.current === total) return;
    lastTotal.current = total;
    fit();
  }, [total, fit]);

  useImperativeHandle(
    ref,
    () => ({
      zoomTo: (zoom) => zoomAt(...middle(), zoom, true),
      zoomBy: (factor) => zoomAt(...middle(), view.current.z * factor, true),
      fit: () => fit(true),
      show(id) {
        const frame = [...frames.current][0];
        const element = frame?.contentDocument?.querySelector<HTMLElement>(`[data-sec="${id}"]`);
        if (!element) return;
        const { x, z } = view.current;
        const box = element.getBoundingClientRect();
        const height = stage.current!.clientHeight;
        const top = view.current.y + box.top * z;
        if (top > TOP - 10 && top + Math.min(box.height * z, height * 0.5) < height - 90) return;
        place(x, TOP + 30 - box.top * z, z, true);
      },
      spotAt(x, y) {
        for (const frame of frames.current) {
          const box = frame.getBoundingClientRect();
          if (x > box.left && x < box.right && y > box.top - 60 && y < box.bottom + 60) return spotIn(frame.contentDocument!.body, (y - box.top) / view.current.z, firstSpot(latest.current.draft.page));
        }
        return null;
      },
    }),
    [fit, middle, place, zoomAt],
  );

  /* Scrolling pans, pinching or Ctrl/⌘ with the wheel zooms, and fingers do both. The same rules apply over the page and around it. */
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const listen = useCallback(
    (target: HTMLElement | Document, toScreen: (x: number, y: number) => [number, number]) => {
      const wheel = (event: WheelEvent) => {
        event.preventDefault();
        const unit = event.deltaMode === 1 ? 20 : 1;
        if (event.ctrlKey || event.metaKey) return zoomAt(...toScreen(event.clientX, event.clientY), view.current.z * Math.exp(Math.min(60, Math.max(-60, -event.deltaY * unit)) * 0.01));
        const { x, y, z } = view.current;
        const [dx, dy] = event.shiftKey && !event.deltaX ? [event.deltaY, 0] : [event.deltaX, event.deltaY];
        place(x - dx * unit, y - dy * unit, z);
      };
      const down = (event: PointerEvent) => {
        if (event.pointerType !== "touch") return;
        const [x, y] = toScreen(event.clientX, event.clientY);
        touches.current.set(event.pointerId, { x, y });
      };
      const move = (event: PointerEvent) => {
        const before = touches.current.get(event.pointerId);
        if (!before || (event.target as Element | null)?.closest?.("[data-ui]")) return;
        const [x, y] = toScreen(event.clientX, event.clientY);
        const other = [...touches.current].find(([id]) => id !== event.pointerId)?.[1];
        touches.current.set(event.pointerId, { x, y });
        if (other) zoomAt((x + other.x) / 2, (y + other.y) / 2, (view.current.z * Math.hypot(x - other.x, y - other.y)) / Math.max(1, Math.hypot(before.x - other.x, before.y - other.y)));
        else place(view.current.x + x - before.x, view.current.y + y - before.y, view.current.z);
      };
      const up = (event: PointerEvent) => touches.current.delete(event.pointerId);
      const list: [string, (event: never) => void][] = [
        ["wheel", wheel],
        ["pointerdown", down],
        ["pointermove", move],
        ["pointerup", up],
        ["pointercancel", up],
      ];
      for (const [name, run] of list) target.addEventListener(name, run as EventListener, { passive: false });
      return () => {
        for (const [name, run] of list) target.removeEventListener(name, run as EventListener);
      };
    },
    [place, zoomAt],
  );

  useEffect(() => listen(stage.current!, (x, y) => [x, y]), [listen]);

  const onReady = useCallback(
    (frame: HTMLIFrameElement) => {
      const inside = frame.contentDocument!;
      frames.current.add(frame);
      inside.documentElement.style.setProperty("--z", String(view.current.z));
      const stop = listen(inside, (x, y) => {
        const box = frame.getBoundingClientRect();
        return [box.left + x * view.current.z, box.top + y * view.current.z];
      });
      const key = (event: KeyboardEvent) => latest.current.onKey(event);
      const keys = (event: KeyboardEvent) => event.code === "Space" && !(event.target as Element).closest?.("[data-typing]") && setSpace(event.type === "keydown");
      inside.addEventListener("keydown", key);
      inside.addEventListener("keydown", keys);
      inside.addEventListener("keyup", keys);
      setReady((n) => n + 1);
      return () => {
        frames.current.delete(frame);
        stop();
        inside.removeEventListener("keydown", key);
        inside.removeEventListener("keydown", keys);
        inside.removeEventListener("keyup", keys);
      };
    },
    [listen],
  );

  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.code !== "Space" || (event.target as Element).closest?.("input, textarea, select, button, [contenteditable]")) return;
      event.preventDefault();
      setSpace(event.type === "keydown");
    };
    addEventListener("keydown", keys);
    addEventListener("keyup", keys);
    return () => {
      removeEventListener("keydown", keys);
      removeEventListener("keyup", keys);
    };
  }, []);

  const [pan, setPan] = useState<{ x: number; y: number } | null>(null);
  const panning = hand || space;

  /* What a click on the page means: pick the section and the part, or type when that text is already picked. */
  function click(event: React.MouseEvent, frame: string, double = false) {
    const target = event.target as Element;
    if (target.closest("[data-ui], [data-typing]")) return;
    if (!target.closest("[data-slide]")) {
      event.preventDefault();
      if (!double) event.stopPropagation();
    }
    const id = target.closest("[data-sec]")?.getAttribute("data-sec");
    if (!id) return;
    const at = target.closest("[data-slide]") ? `items.${target.closest("[data-slide]")!.getAttribute("data-slide")}` : (target.closest("[data-at]")?.getAttribute("data-at") ?? undefined);
    if (canEdit && isText(at) && (double || (chosen?.id === id && chosen.at === at))) {
      props.onChoose({ id, at });
      return props.onType({ frame, id, at: at! });
    }
    props.onChoose({ id, at });
  }

  function file(event: React.DragEvent, done: boolean) {
    const target = event.target as Element;
    if (!canEdit || !event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    const at = target.closest("[data-at$='photo']")?.getAttribute("data-at");
    const id = target.closest("[data-sec]")?.getAttribute("data-sec");
    if (done && id && !shared.some((item) => item.id === id)) props.onPhoto(id, at ?? "photo", event.dataTransfer.files[0]);
  }

  const main = mainSection(page);
  const firstVisible = page.sections.find((section) => !section.hidden);
  const first = firstSpot(page);

  function renderShared(id: string, content: ReactNode) {
    return (
      <div data-sec={id} className="group/sec relative" style={id === "header" ? { zIndex: 40 } : undefined}>
        {content}
        <span
          aria-hidden
          className={`pointer-events-none absolute inset-0 z-40 border-azure ${chosen?.id === id ? "opacity-100" : "opacity-0 group-hover/sec:opacity-60"}`}
          style={{ borderWidth: "calc(2px / var(--z))" }}
        />
      </div>
    );
  }

  return (
    <div ref={stage} className={`absolute inset-0 touch-none overflow-hidden bg-desk ${panning ? "cursor-grab" : ""}`} onClick={(event) => event.target === event.currentTarget && props.onChoose(null)}>
      <div ref={world} className="absolute top-0 left-0 flex origin-top-left" style={{ gap: GAP }} data-ready={ready}>
        {shown.map((item) => {
          const scale = item.key === "desktop" ? 1 : 0.667;
          return (
            <Frame key={item.key} name={item.name} width={item.width} onReady={onReady}>
              <div
                style={{ "--name": item.key } as CSSProperties}
                onClickCapture={(event) => click(event, item.key)}
                onDoubleClickCapture={(event) => click(event, item.key, true)}
                onSubmit={(event) => event.preventDefault()}
                onDragOver={(event) => file(event, false)}
                onDrop={(event) => file(event, true)}
              >
                {chosen?.at && <style>{`[data-sec="${chosen.id}"] [data-at="${chosen.at}"] { outline: calc(2px / var(--z)) solid var(--color-azure); outline-offset: calc(2px / var(--z)); }`}</style>}
                {renderShared("header", <Header name={site.settings.name} menu={draft.menus.main} />)}
                <div>
                  {page.sections.map((section, i) => {
                    const picked = chosen?.id === section.id;
                    const spaced = picked && canEdit && kinds[section.type].controls.includes("space") && !(section.type === "hero" && section.photo.src);
                    const away = section.hidden || section.hideOn.includes(item.key);
                    const top = section === firstVisible;
                    const set = (change: Partial<Section>, tag: string) => props.onSection(section.id, change, `${section.id}.${tag}`);
                    return (
                      <div key={section.id} data-sec={section.id} data-index={i} className={`group/sec relative ${picked ? "z-30" : ""}`}>
                        {drop === i && <Insert />}
                        {section.hidden ? (
                          <div className="flex items-center gap-3 bg-stage/60 px-10 py-5 font-sans text-sm text-slate">
                            <Icon name="eyeOff" /> {nameOf(section)} is hidden from visitors
                          </div>
                        ) : (
                          <div className={away ? "opacity-30" : ""}>
                            <SectionView
                              section={section}
                              site={site}
                              path={path}
                              first={top}
                              main={section === main}
                              edit={{
                                selected: picked && canEdit,
                                typing: typing?.id === section.id && typing.frame === item.key ? typing.at : null,
                                onType: (at, value) => props.onText(section.id, at, value),
                                onEnd: () => props.onType(null),
                              }}
                            />
                          </div>
                        )}
                        <span
                          aria-hidden
                          className={`pointer-events-none absolute inset-0 z-20 border-azure transition-opacity duration-100 ${picked ? "opacity-100" : "opacity-0 group-hover/sec:opacity-50"}`}
                          style={{ borderWidth: "calc(2px / var(--z))" }}
                        />
                        {spaced && (
                          <>
                            <SpaceHandle side="top" section={section} scale={scale} onChange={(value) => set({ top: value }, "top")} />
                            <SpaceHandle side="bottom" section={section} scale={scale} onChange={(value) => set({ bottom: value }, "bottom")} />
                          </>
                        )}
                        {picked && !typing && (
                          <div
                            data-ui=""
                            className={`at-zoom absolute left-0 z-50 flex h-8 items-center gap-0.5 bg-azure px-1 font-sans text-xs whitespace-nowrap text-white ${i === 0 ? "top-22 origin-top-left rounded-r-lg" : "bottom-full origin-bottom-left rounded-t-lg"}`}
                          >
                            {canEdit && i >= first && (
                              <button
                                type="button"
                                tabIndex={-1}
                                aria-label="Drag to move this section"
                                title="Drag to move"
                                className="grid h-7 w-5 cursor-grab touch-none place-items-center active:cursor-grabbing"
                                onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
                                onPointerMove={(event) => event.buttons > 0 && props.onDrop(spotIn(event.currentTarget.ownerDocument.body, event.clientY, first))}
                                onPointerUp={() => {
                                  if (drop !== null) props.onMove(i, drop);
                                  props.onDrop(null);
                                }}
                                onPointerCancel={() => props.onDrop(null)}
                              >
                                <Icon name="grip" />
                              </button>
                            )}
                            <span className="max-w-44 truncate px-1.5 font-medium">{kinds[section.type].name}</span>
                            {canEdit && i >= first && (
                              <>
                                <Tool icon="up" label="Move up" disabled={i === first} onClick={() => props.onMove(i, i - 1)} />
                                <Tool icon="downArrow" label="Move down" disabled={i === page.sections.length - 1} onClick={() => props.onMove(i, i + 2)} />
                                <Tool icon="copy" label="Duplicate" onClick={() => props.onDuplicate(section.id)} />
                                <Tool icon={section.hidden ? "eye" : "eyeOff"} label={section.hidden ? "Show on the website" : "Hide from visitors"} onClick={() => set({ hidden: !section.hidden }, "")} />
                                <Tool icon="trash" label="Delete" onClick={() => props.onRemove(section.id)} />
                              </>
                            )}
                          </div>
                        )}
                        {picked && canEdit && !typing && (
                          <button
                            data-ui=""
                            type="button"
                            tabIndex={-1}
                            aria-label="Add a section below"
                            title="Add a section below"
                            onClick={() => props.onAdd(i + 1)}
                            className="absolute bottom-0 left-1/2 z-50 -mb-4 -ml-4 grid size-8 place-items-center rounded-full bg-azure text-white shadow-md hover:bg-royal"
                            style={{ transform: "scale(calc(1 / var(--z)))" }}
                          >
                            <Icon name="plus" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                  <div className="relative">{drop === page.sections.length && <Insert />}</div>
                  {page.sections.length === 0 && (
                    <div className="grid place-items-center gap-4 px-10 py-40 text-center">
                      <p className="text-slate">This page is empty.</p>
                      {canEdit && (
                        <button data-ui="" type="button" onClick={() => props.onAdd(0)} className="squircle rounded-xl bg-azure px-5 py-3 font-sans text-sm font-medium text-white">
                          Add the first section
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {renderShared("strip", <ContactStrip contact={draft.contact} settings={site.settings} />)}
                {renderShared("footer", <Footer settings={site.settings} menus={draft.menus} />)}
              </div>
            </Frame>
          );
        })}
      </div>
      {panning && (
        <div
          className={`absolute inset-0 touch-none ${pan ? "cursor-grabbing" : "cursor-grab"}`}
          onPointerDown={(event) => {
            if (event.pointerType === "touch") return;
            event.currentTarget.setPointerCapture(event.pointerId);
            setPan({ x: event.clientX - view.current.x, y: event.clientY - view.current.y });
          }}
          onPointerMove={(event) => pan && place(event.clientX - pan.x, event.clientY - pan.y, view.current.z)}
          onPointerUp={() => setPan(null)}
          onPointerCancel={() => setPan(null)}
        />
      )}
    </div>
  );
}

export const textAt = (section: Section, at: string) => String(getIn(section, at) ?? "");
