"use client";

import { useEffect, useState, useCallback } from "react";

/**
 * Drop-in replacement for useState that persists to localStorage.
 * SSR-safe: reads the initial value only after mount, so the server-rendered
 * HTML and the first client render always match (no hydration mismatch).
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(initialValue);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        setValue(JSON.parse(raw));
      }
    } catch {
      // Corrupt or inaccessible storage — fall back to the initial value.
    } finally {
      setHydrated(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved =
          typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        try {
          window.localStorage.setItem(key, JSON.stringify(resolved));
        } catch {
          // Storage full or unavailable — state still updates in memory.
        }
        return resolved;
      });
    },
    [key]
  );

  return [value, update, hydrated];
}
