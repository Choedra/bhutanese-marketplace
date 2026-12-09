"use client";

import { CheckCircle2, X } from "lucide-react";
import { create } from "zustand";

type Toast = { id: number; message: string };

const useToasts = create<{ toasts: Toast[]; dismiss: (id: number) => void }>((set) => ({
  toasts: [],
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

let nextId = 1;
const SHOW_MS = 4000;

/**
 * A short "done" message at the bottom of the screen, for actions that finish without a visible
 * change on the page (posting, deleting, sending). Callable from anywhere, including mutation
 * callbacks that run after the user has moved to another page.
 */
export function toast(message: string) {
  const id = nextId++;
  // Keep at most two on screen: a new one pushes the oldest out.
  useToasts.setState((state) => ({ toasts: [...state.toasts.slice(-1), { id, message }] }));
  setTimeout(() => useToasts.getState().dismiss(id), SHOW_MS);
}

/** Where toasts appear. Rendered once, in the root layout. Sits above the phone tab bar. */
export function Toaster() {
  const toasts = useToasts((state) => state.toasts);
  const dismiss = useToasts((state) => state.dismiss);
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-8"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl bg-ink py-2.5 pl-4 pr-1.5 text-sm font-medium text-white shadow-lg [animation:toast-in_200ms_ease-out_both]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-trust" aria-hidden="true" />
          <span className="flex-1">{t.message}</span>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg opacity-70 hover:opacity-100"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
