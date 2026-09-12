export type FilmCategory = "Feature" | "Short" | "Documentary" | "Experimental";

export interface Comment {
  id: string;
  author: string;
  avatarUrl?: string | null;
  text: string;
  timestamp: number;
}

export interface Film {
  id: string;
  dbId?: number;
  title: string;
  tagline: string;
  synopsis: string;
  year: number;
  releaseDate?: string;
  runtime: string; // e.g. "12:40"
  director: string;
  category: FilmCategory;
  genres: string[];
  /** Path under /public, e.g. "/videos/film.mp4" */
  videoSrc: string;
  thumbnailUrl?: string | null;
  createdAt?: string;
  featured?: boolean;
}

export interface EngagementState {
  rating: number;
  ratingCount: number;
  userRating: number;
  comments: Comment[];
}
