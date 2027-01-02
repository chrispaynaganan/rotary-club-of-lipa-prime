"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

type Toast = { id: number; text: string; undo?: () => void; bad?: boolean };
const Context = createContext<(text: string, more?: Omit<Toast, "id" | "text">) => void>(() => {});

/** Says what just happened, with a way to take it back. */
export const useToast = () => useContext(Context);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const show = useCallback((text: string, more: Omit<Toast, "id" | "text"> = {}) => setToast({ id: Date.now(), text, ...more }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.undo || toast.bad ? 9000 : 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <Context.Provider value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-5 max-md:bottom-20 z-60 flex justify-center">
        {toast && (
          <div
            key={toast.id}
            className={`rise squircle pointer-events-auto flex min-h-12 max-w-lg items-center gap-4 rounded-2xl py-2 pr-2 pl-5 font-sans text-sm text-white shadow-panel ${toast.bad ? "bg-red-900" : "bg-black"}`}
          >
            <span className="py-1">{toast.text}</span>
            {toast.undo ? (
              <button
                type="button"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
                className="squircle min-h-9 rounded-xl px-4 font-medium text-gold dark:text-gold-deep hover:bg-white/10"
              >
                Undo
              </button>
            ) : (
              <button type="button" onClick={() => setToast(null)} className="squircle min-h-9 rounded-xl px-3 text-white/75 hover:bg-white/10">
                Close
              </button>
            )}
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
