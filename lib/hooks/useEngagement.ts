"use client";

import { useCallback, useEffect, useState } from "react";
import { EngagementState } from "../types";

function defaultState(): EngagementState {
  return {
    rating: 0,
    ratingCount: 0,
    userRating: 0,
    comments: [],
  };
}

export function useEngagement(filmId: string) {
  const [state, setState] = useState<EngagementState>(defaultState);
  const [hydrated, setHydrated] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch(`/api/engagement?filmId=${encodeURIComponent(filmId)}`);
    if (!response.ok) return;
    const data = await response.json();
    setState({ rating: data.rating, ratingCount: data.ratingCount, userRating: data.userRating, comments: data.comments });
    setHydrated(true);
  }, [filmId]);

  useEffect(() => { refresh().catch(() => setHydrated(true)); }, [refresh]);

  const setRating = useCallback(async (rating: number) => {
    const response = await fetch("/api/engagement", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filmId, action: "rating", rating }) });
    if (!response.ok) throw new Error("Rating failed");
    const data = await response.json();
    setState({ rating: data.rating, ratingCount: data.ratingCount, userRating: data.userRating, comments: data.comments });
  }, [filmId]);

  const addComment = useCallback(async (text: string) => {
    const response = await fetch("/api/engagement", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filmId, action: "comment", text }) });
    if (!response.ok) throw new Error("Comment failed");
    const data = await response.json();
    setState({ rating: data.rating, ratingCount: data.ratingCount, userRating: data.userRating, comments: data.comments });
  }, [filmId]);

  return { state, hydrated, setRating, addComment };
}
