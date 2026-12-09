"use client";

import { useSyncExternalStore } from "react";

export type AdminTheme = "dark" | "light";

const KEY = "bhutanese-marketplace-admin-theme";
const listeners = new Set<() => void>();

function read(): AdminTheme {
  try {
    return localStorage.getItem(KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The admin area's colour theme: dark unless the admin switched to light. Remembered on this device. */
export function useAdminTheme() {
  const theme = useSyncExternalStore(subscribe, read, () => "dark" as AdminTheme);
  const setTheme = (next: AdminTheme) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Private mode can refuse storage; the switch then lasts until the page reloads.
    }
    listeners.forEach((listener) => listener());
  };
  return { theme, toggle: () => setTheme(theme === "dark" ? "light" : "dark") };
}
