"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Counts a page view and how long the page was in view. Sets no cookie and stores nothing in the browser. */
export function VisitCounter() {
  const path = usePathname();

  useEffect(() => {
    const id = crypto.randomUUID();
    const source = document.referrer && new URL(document.referrer).host !== location.host ? document.referrer : "";
    let shown = document.visibilityState === "visible" ? performance.now() : 0;
    let total = 0;

    const send = () => navigator.sendBeacon("/api/visit", JSON.stringify({ id, path, source, seconds: Math.round(total / 1000) }));
    const pause = () => {
      if (!shown) return;
      total += performance.now() - shown;
      shown = 0;
      send();
    };
    const change = () => {
      if (document.visibilityState === "hidden") pause();
      else shown = performance.now();
    };

    send();
    document.addEventListener("visibilitychange", change);
    return () => {
      document.removeEventListener("visibilitychange", change);
      pause();
    };
  }, [path]);

  return null;
}
