"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Bookmark, Play } from "lucide-react";
import { Film } from "@/lib/types";
import clsx from "clsx";

interface MovieCardProps {
  film: Film;
  onPlay: (film: Film) => void;
  onMoreInfo: (film: Film) => void;
  isWatchlisted: boolean;
  onToggleWatchlist: (id: string) => void;
}

export default function MovieCard({
  film,
  onPlay,
  onMoreInfo,
  isWatchlisted,
  onToggleWatchlist,
}: MovieCardProps) {
  const [hovered, setHovered] = useState(false);
  const [videoAvailable, setVideoAvailable] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleEnter = () => {
    setHovered(true);
    videoRef.current?.play().catch(() => {});
  };

  const handleLeave = () => {
    setHovered(false);
    const v = videoRef.current;
    if (v) {
      v.pause();
      v.currentTime = 0;
    }
  };

  return (
    <motion.div
      layout
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onClick={() => onMoreInfo(film)}
      animate={{ scale: hovered ? 1.08 : 1, zIndex: hovered ? 20 : 1 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="group relative min-w-0 cursor-pointer overflow-hidden rounded-md border border-celluloid bg-reel"
    >
      <div className="relative aspect-cinema w-full overflow-hidden">
        {film.thumbnailUrl && <img src={film.thumbnailUrl} alt={`Thumbnail ${film.title}`} className={clsx("absolute inset-0 h-full w-full object-cover transition-opacity duration-500", hovered ? "opacity-0" : "opacity-100")} />}
        <video
          ref={videoRef}
          src={film.videoSrc}
          muted
          loop
          playsInline
          preload="auto"
          onError={() => setVideoAvailable(false)}
          className={clsx(
            "h-full w-full object-cover transition-opacity duration-500",
            videoAvailable ? (film.thumbnailUrl && !hovered ? "opacity-0" : "opacity-100") : "opacity-0"
          )}
        />
        {!videoAvailable && <div className="absolute inset-0 flex items-center justify-center bg-reel px-4 text-center font-body text-sm text-ash">Video belum tersedia</div>}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void/95 via-void/10 to-transparent" />

        <span className="absolute left-2 top-2 rounded bg-void/70 px-2 py-0.5 font-body text-[10px] tracking-wide text-gold-soft">
          {film.runtime}
        </span>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleWatchlist(film.id);
          }}
          aria-label={
            isWatchlisted ? "Remove from watchlist" : "Add to watchlist"
          }
          className="absolute right-2 top-2 rounded-full bg-void/70 p-1.5 text-bone transition-colors hover:bg-void"
        >
          <Bookmark
            className={clsx(
              "h-3.5 w-3.5",
              isWatchlisted && "fill-gold text-gold"
            )}
          />
        </button>

        <motion.button
          onClick={(e) => {
            e.stopPropagation();
            onPlay(film);
          }}
          initial={false}
          animate={{ opacity: hovered ? 1 : 0, scale: hovered ? 1 : 0.8 }}
          transition={{ duration: 0.25 }}
          className="absolute inset-0 m-auto flex h-11 w-11 items-center justify-center rounded-full bg-gold/90 text-void"
          aria-label={`Play ${film.title}`}
        >
          <Play className="h-[1.125rem] w-[1.125rem] fill-void" strokeWidth={0} />
        </motion.button>
      </div>

      <div className="p-3">
        <p className="truncate font-display text-sm font-medium text-bone">
          {film.title}
        </p>
        <p className="mt-0.5 truncate font-body text-xs text-ash">
          {film.genres.join(" · ")}
        </p>
      </div>
    </motion.div>
  );
}
