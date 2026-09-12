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

// Mengubah tipe parameter menjadi string atau number agar lebih fleksibel
export function useEngagement(filmId: string | number) {
  const [state, setState] = useState<EngagementState>(defaultState);
  const [hydrated, setHydrated] = useState(false);

  // Fungsi pembantu internal untuk memastikan ID dikirim dalam bentuk Angka Murni yang dipahami TiDB
  const getCleanId = useCallback((): number => {
    const cleaned = String(filmId).replace("uploaded-", "");
    return Number(cleaned) || 0;
  }, [filmId]);

  const refresh = useCallback(async () => {
    const cleanId = getCleanId();
    if (!cleanId) return;

    const response = await fetch(`/api/engagement?filmId=${cleanId}`);
    if (!response.ok) return;
    const data = await response.json();
    setState({ rating: data.rating, ratingCount: data.ratingCount, userRating: data.userRating, comments: data.comments });
    setHydrated(true);
  }, [getCleanId]);

  useEffect(() => { refresh().catch(() => setHydrated(true)); }, [refresh]);

  const setRating = useCallback(async (rating: number) => {
    const cleanId = getCleanId();
    const response = await fetch("/api/engagement", { 
      method: "POST", 
      headers: { "Content-Type": "application/json" }, 
      body: JSON.stringify({ filmId: cleanId, action: "rating", rating }) 
    });
    if (!response.ok) throw new Error("Rating failed");
    const data = await response.json();
    setState({ rating: data.rating, ratingCount: data.ratingCount, userRating: data.userRating, comments: data.comments });
  }, [getCleanId]);

  const addComment = useCallback(async (text: string) => {
    const cleanId = getCleanId();
    const response = await fetch("/api/engagement", { 
      method: "POST", 
      headers: { "Content-Type": "application/json" }, 
      body: JSON.stringify({ filmId: cleanId, action: "comment", text }) 
    });
    if (!response.ok) throw new Error("Comment failed");
    const data = await response.json();
    setState({ rating: data.rating, ratingCount: data.ratingCount, userRating: data.userRating, comments: data.comments });
  }, [getCleanId]);

  return { state, hydrated, setRating, addComment };
}
