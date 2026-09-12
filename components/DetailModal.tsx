"use client";

import { motion } from "framer-motion";
import { Bookmark, Play, Star, X } from "lucide-react";
import clsx from "clsx";
import { Film } from "@/lib/types";
import { useWatchlist } from "@/lib/hooks/useWatchlist";
import { useEngagement } from "@/lib/hooks/useEngagement";

interface DetailModalProps {
  film: Film;
  onClose: () => void;
  onPlay: (film: Film) => void;
}

export default function DetailModal({ film, onClose, onPlay }: DetailModalProps) {
  const { isWatchlisted, toggle } = useWatchlist();
const { state } = useEngagement(film.dbId || film.id);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[65] flex items-center justify-center bg-void/80 p-4 backdrop-blur-sm sm:p-8"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="glass-panel relative max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto overflow-x-hidden rounded-xl border border-gold/15 sm:max-h-[calc(100vh-4rem)]"
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 rounded-full bg-void/70 p-2 text-bone hover:bg-void"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative aspect-cinema max-h-[34vh] w-full overflow-hidden">
          <video
            src={film.videoSrc}
            muted
            autoPlay
            loop
            playsInline
            preload="metadata"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-reel via-transparent to-transparent" />
        </div>

        <div className="p-5 sm:p-7">
          <p className="font-body text-xs tracking-[0.3em] text-gold/80">
            {film.category.toUpperCase()} · {film.releaseDate ? new Date(`${film.releaseDate.slice(0, 10)}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : film.year} · {film.runtime}
          </p>
          <h3 className="mt-2 break-words font-display text-2xl font-medium text-bone sm:text-3xl">
            {film.title}
          </h3>
          <p className="mt-1 font-display text-base text-gold-soft/90">
            {film.tagline}
          </p>
          <p className="mt-4 max-h-40 overflow-y-auto pr-2 text-balance font-body text-sm leading-relaxed text-ash sm:max-h-48">
            {film.synopsis}
          </p>
          <p className="mt-4 font-body text-xs text-ash/70">
            Directed by {film.director} · {film.genres.join(", ")} · {state.rating.toFixed(1)} / 5 ({state.ratingCount} ratings)
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onPlay(film)}
              className="flex items-center gap-2 rounded-md bg-gold px-6 py-3 font-display text-sm font-semibold text-void transition-transform duration-300 hover:scale-[1.03]"
            >
              <Play className="h-4 w-4 fill-void" strokeWidth={0} />
              Play
            </button>
            <button
              onClick={() => toggle(film.id)}
              className={clsx(
                "flex items-center gap-2 rounded-md border px-6 py-3 font-display text-sm font-medium transition-colors duration-300",
                isWatchlisted(film.id)
                  ? "border-gold/60 bg-gold/15 text-gold-soft"
                  : "border-bone/20 bg-white/5 text-bone hover:bg-white/10"
              )}
            >
              <Bookmark
                className={clsx(
                  "h-4 w-4",
                  isWatchlisted(film.id) && "fill-current"
                )}
              />
              {isWatchlisted(film.id) ? "In Watchlist" : "Add to Watchlist"}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
