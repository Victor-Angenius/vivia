"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Maximize,
  Minimize,
  MessageCircle,
  Pause,
  Play,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Film } from "@/lib/types";
import SocialPanel from "./SocialPanel";

interface VideoPlayerProps {
  film: Film;
  onClose: () => void;
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

function formatReleaseDate(film: Film) {
  if (!film.releaseDate) return String(film.year);
  const date = new Date(`${film.releaseDate.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? String(film.year)
    : date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

export default function VideoPlayer({ film, onClose }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const ambientRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>();

  const [playing, setPlaying] = useState(true);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);

  // Keep the ambient backlight video roughly in sync with the main clip.
  useEffect(() => {
    const main = videoRef.current;
    const ambient = ambientRef.current;
    if (!main || !ambient) return;
    if (playing) {
      main.play().catch(() => {});
      ambient.play().catch(() => {});
    } else {
      main.pause();
      ambient.pause();
    }
  }, [playing]);

  // FIX: Pengaman volume ketat (menghindari error angka di luar range)
  useEffect(() => {
    if (videoRef.current) {
      const validatedVolume = Math.max(0, Math.min(1, volume));
      if (!isNaN(validatedVolume)) {
        videoRef.current.volume = validatedVolume;
      }
    }
  }, [volume]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  const resetHideTimer = useCallback(() => {
    setControlsVisible(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (playing) setControlsVisible(false);
    }, 3000);
  }, [playing]);

  useEffect(() => {
    resetHideTimer();
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [resetHideTimer]);

  useEffect(() => {
    const onFsChange = () =>
      setFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Keyboard shortcuts: space to toggle, esc to close, arrows to seek.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.code === "Escape") {
        onClose();
      } else if (e.code === "ArrowRight" && videoRef.current) {
        videoRef.current.currentTime += 10;
      } else if (e.code === "ArrowLeft" && videoRef.current) {
        videoRef.current.currentTime -= 10;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      containerRef.current.requestFullscreen().catch(() => {});
    }
  };

  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <motion.div
      ref={containerRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      onMouseMove={resetHideTimer}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-void"
    >
      {/* Ambient backlight — blurred, oversized copy of the same clip */}
      <video
        ref={ambientRef}
        src={film.videoSrc}
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-3xl"
      />

      <div className="relative h-full w-full">
        <video
          ref={videoRef}
          src={film.videoSrc}
          autoPlay
          playsInline
          preload="auto"
          className="h-full w-full object-contain"
          onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onClick={() => setPlaying((p) => !p)}
          onEnded={() => setPlaying(false)}
        />

        {/* Top bar */}
        <motion.div
          animate={{ opacity: controlsVisible ? 1 : 0 }}
          transition={{ duration: 0.3 }}
          className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between bg-gradient-to-b from-void/85 to-transparent p-5 sm:p-8"
        >
          <div className="pointer-events-auto">
            <button
              onClick={onClose}
              aria-label="Close player"
              className="flex items-center gap-2 rounded-full bg-void/60 px-3 py-2 text-bone transition-colors hover:bg-void/90"
            >
              <X className="h-4 w-4" />
              <span className="font-body text-sm">Close</span>
            </button>
          </div>
          <div className="pointer-events-auto text-right">
            <p className="font-display text-lg font-medium text-bone">
              {film.title}
            </p>
            <p className="font-body text-xs text-ash">
              {film.director} · {formatReleaseDate(film)}
            </p>
          </div>
        </motion.div>

        {/* Center play/pause tap target for mobile */}
        {!playing && (
          <button
            onClick={() => setPlaying(true)}
            aria-label="Play"
            className="absolute inset-0 flex items-center justify-center"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gold/90 shadow-glow">
              <Play className="h-6 w-6 fill-void text-void" strokeWidth={0} />
            </span>
          </button>
        )}

        {/* Bottom control bar */}
        <motion.div
          animate={{ opacity: controlsVisible ? 1 : 0 }}
          transition={{ duration: 0.3 }}
          className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-void/90 to-transparent p-5 sm:p-8"
        >
          <div className="pointer-events-auto flex flex-col gap-3">
            <input
              type="range"
              className="scrub w-full"
              min={0}
              max={duration || 0}
              step={0.1}
              value={current}
              onChange={(e) => {
                const t = Number(e.target.value);
                setCurrent(t);
                if (videoRef.current) videoRef.current.currentTime = t;
              }}
              aria-label="Seek"
            />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? "Pause" : "Play"}
                  className="text-bone transition-colors hover:text-gold-soft"
                >
                  {playing ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="h-5 w-5 fill-current" />
                  )}
                </button>

                <div className="group/vol flex items-center gap-2">
                  <button
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? "Unmute" : "Mute"}
                    className="text-bone transition-colors hover:text-gold-soft"
                  >
                    <VolumeIcon className="h-[1.125rem] w-[1.125rem]" />
                  </button>
                  <input
                    type="range"
                    className="scrub w-0 opacity-0 transition-all duration-300 group-hover/vol:w-20 group-hover/vol:opacity-100"
                    min={0}
                    max={1}
                    step={0.01}
                    // FIX: Amankan agar tampilan slider input tidak ikut memproses nilai minus
                    value={muted ? 0 : Math.max(0, Math.min(1, volume))}
                    onChange={(e) => {
                      const newVolume = Number(e.target.value);
                      // Amankan nilai sebelum disimpan ke dalam state
                      setVolume(Math.max(0, Math.min(1, newVolume)));
                      setMuted(false);
                    }}
                    aria-label="Volume"
                  />
                </div>

                <span className="font-body text-xs tabular-nums text-ash">
                  {formatTime(current)} / {formatTime(duration)}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <button
                  onClick={() => setPanelOpen((p) => !p)}
                  aria-label="Toggle comments"
                  className="text-bone transition-colors hover:text-gold-soft"
                >
                  <MessageCircle className="h-[1.125rem] w-[1.125rem]" />
                </button>
                <button
                  onClick={toggleFullscreen}
                  aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
                  className="text-bone transition-colors hover:text-gold-soft"
                >
                  {fullscreen ? (
                    <Minimize className="h-[1.125rem] w-[1.125rem]" />
                  ) : (
                    <Maximize className="h-[1.125rem] w-[1.125rem]" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      <SocialPanel
        film={film}
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
      />
    </motion.div>
  );
}
