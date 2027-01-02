"use client";

import { useCallback, useRef, useState } from "react";
import type { Content, DocKey } from "@/content/defaults";
import { saveDoc } from "@/server/actions";
import { useToast } from "./toast";

/**
 * Settings save themselves, one change at a time. The screen updates straight away; if saving fails it goes back
 * and says why. Every change can be undone from the message that confirms it.
 */
export function useDoc<K extends DocKey>(key: K, saved: Content[K], version: number) {
  const [value, setValue] = useState(saved);
  const [busy, setBusy] = useState(false);
  const waiting = useRef(0);
  const latest = useRef(saved);
  const stored = useRef(saved);
  const at = useRef(version);
  const queue = useRef(Promise.resolve());
  const toast = useToast();

  const save = useCallback(
    (change: Partial<Content[K]>, message = "Saved.") => {
      const before = latest.current;
      const next = { ...before, ...change };
      latest.current = next;
      setValue(next);
      waiting.current++;
      setBusy(true);
      queue.current = queue.current.then(async () => {
        const answer = await saveDoc(key, next, at.current).catch((): Awaited<ReturnType<typeof saveDoc>> => ({ error: "That couldn’t be saved. Check your connection and try again." }));
        if (answer.version !== undefined) {
          at.current = answer.version;
          stored.current = answer.value as Content[K];
        }
        // The last change to finish decides what the screen shows: what is really stored.
        if (--waiting.current === 0) {
          latest.current = stored.current;
          setValue(stored.current);
          setBusy(false);
        }
        if (answer.version === undefined) toast(answer.error ?? "That couldn’t be saved.", { bad: true });
        else toast(message, { undo: () => undo.current(before) });
      });
    },
    [key, toast],
  );
  const undo = useRef((before: Content[K]) => save(before, "Changed back."));
  return { value, save, busy };
}
