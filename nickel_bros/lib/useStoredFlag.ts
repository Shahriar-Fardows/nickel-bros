"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * A yes/no preference that outlives the tab.
 *
 * Reading localStorage during render would disagree with what the server
 * rendered, and reading it in an effect means setting state from an
 * effect — the thing that makes a component paint twice for no reason.
 * useSyncExternalStore is the way out: the server and the first paint
 * both get `fallback`, the real value arrives in the same commit as
 * hydration, and a change in another tab arrives on its own.
 */
const listeners = new Set<() => void>();

function announce() {
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}

export function useStoredFlag(
  key: string,
  fallback: boolean
): [boolean, (next: boolean) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => {
      const stored = window.localStorage.getItem(key);
      return stored === null ? fallback : stored === "on";
    },
    () => fallback
  );

  const set = useCallback(
    (next: boolean) => {
      window.localStorage.setItem(key, next ? "on" : "off");
      announce();
    },
    [key]
  );

  return [value, set];
}
