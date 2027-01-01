"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const empty = '<!doctype html><html lang="en-PH"><head><title>Page</title></head><body class="canvas"></body></html>';

/**
 * A page drawn at one screen size. It is its own small window, so the website's rules for phones, tablets and
 * desktops apply exactly as they will for visitors, while React keeps it in step with the editor.
 */
export function Frame({ name, width, onReady, children }: { name: string; width: number; onReady: (frame: HTMLIFrameElement) => () => void; children: ReactNode }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [body, setBody] = useState<HTMLElement | null>(null);
  const [height, setHeight] = useState(1200);

  useEffect(() => {
    if (!body) return;
    const size = new ResizeObserver(() => setHeight(Math.ceil(body.getBoundingClientRect().height)));
    size.observe(body);
    const done = onReady(frame.current!);
    return () => {
      size.disconnect();
      done();
    };
  }, [body, onReady]);

  return (
    <div style={{ width }} className="relative shrink-0">
      <p className="at-zoom absolute bottom-full left-0 origin-bottom-left pb-2 font-sans text-xs whitespace-nowrap text-slate">
        {name}, {width}
      </p>
      <iframe
        ref={frame}
        title={`${name} view of the page`}
        srcDoc={empty}
        style={{ width, height }}
        className="block bg-page shadow-xl shadow-navy/15"
        onLoad={() => {
          const inside = frame.current!.contentDocument!;
          for (const style of document.querySelectorAll('link[rel="stylesheet"], style')) inside.head.append(style.cloneNode(true));
          setBody(inside.body);
        }}
      />
      {body && createPortal(children, body)}
    </div>
  );
}
