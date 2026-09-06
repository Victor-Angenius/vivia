"use client";

import { createContext, createElement, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

interface WatchlistContextValue {
  ids: string[];
  hydrated: boolean;
  isWatchlisted: (id: string) => boolean;
  toggle: (id: string) => void;
  setAccount: (email: string | null) => void;
}

const WatchlistContext = createContext<WatchlistContextValue | null>(null);

export function WatchlistProvider({ children }: { children: ReactNode }) {
  const [accountKey, setAccountKey] = useState("guest");
  const [buckets, setBuckets] = useState<Record<string, string[]>>({ guest: [] });
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try { setBuckets(JSON.parse(window.localStorage.getItem("watchlist-by-account") ?? "{}")); } catch { setBuckets({ guest: [] }); }
    setHydrated(true);
  }, []);

  // Anonymous sessions must never expose the previous account's saved films.
  const ids = accountKey === "guest" ? [] : buckets[accountKey] ?? [];
  const setIds = (next: string[] | ((previous: string[]) => string[])) => {
    setBuckets((previous) => {
      const updated = typeof next === "function" ? next(previous[accountKey] ?? []) : next;
      const result = { ...previous, [accountKey]: updated };
      try { window.localStorage.setItem("watchlist-by-account", JSON.stringify(result)); } catch {}
      return result;
    });
  };

  const isWatchlisted = useCallback((id: string) => ids.includes(id), [ids]);

  const toggle = useCallback(
    (id: string) => {
      setIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]
      );
    },
    [setIds]
  );

  const setAccount = useCallback((email: string | null) => setAccountKey(email ?? "guest"), []);
  return createElement(WatchlistContext.Provider, { value: { ids, hydrated, isWatchlisted, toggle, setAccount } }, children);
}

export function useWatchlist() {
  const context = useContext(WatchlistContext);
  if (!context) throw new Error("useWatchlist must be used inside WatchlistProvider");
  return context;
}
