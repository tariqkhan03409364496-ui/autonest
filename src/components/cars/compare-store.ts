"use client";

import { useSyncExternalStore } from "react";

// The compare list is kept in the browser (localStorage), up to 3 cars.
export const MAX_COMPARE = 3;
const KEY = "autonest:compare";
const listeners = new Set<() => void>();
let cache: string[] | null = null;

function read(): string[] {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(raw) ? raw.filter((x) => typeof x === "string" && /^[0-9a-f-]{36}$/.test(x)).slice(0, MAX_COMPARE) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(ids: string[]) {
  cache = ids;
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* private mode: keep in memory */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const empty: string[] = [];

export function useCompareList() {
  const ids = useSyncExternalStore(subscribe, read, () => empty);
  return {
    ids,
    has: (id: string) => ids.includes(id),
    toggle: (id: string) => {
      const current = read();
      if (current.includes(id)) write(current.filter((x) => x !== id));
      else if (current.length < MAX_COMPARE) write([...current, id]);
    },
    remove: (id: string) => write(read().filter((x) => x !== id)),
    clear: () => write([]),
  };
}
