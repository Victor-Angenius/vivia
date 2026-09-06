"use client";

import { motion } from "framer-motion";
import { Bookmark, Play, X } from "lucide-react";
import { Film } from "@/lib/types";

interface WatchlistPanelProps {
  films: Film[];
  onClose: () => void;
  onPlay: (film: Film) => void;
  onRemove: (id: string) => void;
}

export default function WatchlistPanel({
  films,
  onClose,
  onPlay,
  onRemove,
}: WatchlistPanelProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[65] flex items-start justify-center bg-void/80 p-4 backdrop-blur-sm sm:items-center sm:p-8"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 12 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="glass-panel mt-16 w-full max-w-2xl overflow-hidden rounded-xl border border-gold/15 sm:mt-0"
      >
        <div className="flex items-center justify-between border-b border-gold/10 px-6 py-4">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-gold" />
            <h3 className="font-display text-lg font-medium text-bone">
              My Watchlist
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-ash hover:bg-white/5 hover:text-bone"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-2 overflow-y-auto p-4">
          {films.length === 0 && (
            <p className="px-2 py-8 text-center font-body text-sm text-ash">
              Nothing saved yet. Tap the bookmark icon on any film to add it
              here.
            </p>
          )}
          {films.map((film) => (
            <div
              key={film.id}
              className="flex items-center gap-3 rounded-lg border border-celluloid bg-white/[0.02] p-2 transition-colors hover:bg-white/[0.05]"
            >
              <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded">
                <video
                  src={film.videoSrc}
                  muted
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-medium text-bone">
                  {film.title}
                </p>
                <p className="truncate font-body text-xs text-ash">
                  {film.category} · {film.runtime}
                </p>
              </div>
              <button
                onClick={() => onPlay(film)}
                aria-label={`Play ${film.title}`}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-gold/90 text-void"
              >
                <Play className="h-3.5 w-3.5 fill-void" strokeWidth={0} />
              </button>
              <button
                onClick={() => onRemove(film.id)}
                aria-label={`Remove ${film.title} from watchlist`}
                className="flex h-8 w-8 items-center justify-center rounded-full text-ash hover:bg-white/5 hover:text-bone"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
