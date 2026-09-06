import { Film } from "./types";

/**
 * All video/poster assets are expected to live locally under /public.
 * Drop your .mp4 files into /public/videos using the filenames referenced below.
 */
export const films: Film[] = [
];

export const heroBackgroundImage = "/videos/hero-bg.jpg";

export const categories: Film["category"][] = [
  "Feature",
  "Short",
  "Documentary",
  "Experimental",
];
