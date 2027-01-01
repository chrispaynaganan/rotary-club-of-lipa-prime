import type { ElementType } from "react";
import { Typing } from "./typing";

/** Only set on the editor's canvas. It marks each part so a click can find it, and lets text be typed in place. */
export type Edit = { selected: boolean; typing: string | null; onType: (at: string, value: string) => void; onEnd: () => void };

export function Txt({ edit, at, value, as: Tag = "p", className = "", multi, hint = "Add text" }: { edit?: Edit; at: string; value: string; as?: ElementType; className?: string; multi?: boolean; hint?: string }) {
  if (edit?.typing === at) return <Typing key="typing" as={Tag} value={value} multi={multi} className={className} onType={(text) => edit.onType(at, text)} onEnd={edit.onEnd} />;
  const style = multi ? `${className} whitespace-pre-line` : className;
  if (!value)
    return edit?.selected ? (
      <Tag data-at={at} className={`${style} opacity-45`}>
        {hint}
      </Tag>
    ) : null;
  return (
    <Tag data-at={edit ? at : undefined} className={style}>
      {value}
    </Tag>
  );
}
