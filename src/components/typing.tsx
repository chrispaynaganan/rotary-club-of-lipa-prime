"use client";

import { useEffect, useRef, type ElementType } from "react";

/** Text being typed on the canvas. React leaves it alone until typing ends, so the cursor never jumps. */
export function Typing({ as: Tag, value, multi, className, onType, onEnd }: { as: ElementType; value: string; multi?: boolean; className: string; onType: (value: string) => void; onEnd: () => void }) {
  const box = useRef<HTMLElement>(null);
  const first = useRef(value);

  useEffect(() => {
    const element = box.current!;
    const view = element.ownerDocument.defaultView!;
    element.textContent = first.current;
    element.focus({ preventScroll: true });
    const range = element.ownerDocument.createRange();
    range.selectNodeContents(element);
    view.getSelection()?.removeAllRanges();
    view.getSelection()?.addRange(range);
  }, []);

  return (
    <Tag
      ref={box}
      role="textbox"
      aria-multiline={multi}
      aria-label="Edit text"
      data-typing=""
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck
      className={`${className} ${multi ? "whitespace-pre-wrap" : ""}`}
      onInput={() => {
        const text = box.current!.innerText.replace(/\u00a0/g, " ").replace(/\n$/, "");
        onType(multi ? text : text.replace(/\s*\n\s*/g, " "));
      }}
      onKeyDown={(event: React.KeyboardEvent) => {
        event.stopPropagation();
        if (event.key === "Escape" || (event.key === "Enter" && (!multi || event.metaKey || event.ctrlKey))) {
          event.preventDefault();
          onEnd();
        }
      }}
      onBlur={onEnd}
    />
  );
}
