"use client";

import { useState } from "react";
import { Info, Play } from "lucide-react";
import { Film } from "@/lib/types";

interface HeroSectionProps {
  films: Film[];
  onPlay: (film: Film) => void;
  onMoreInfo: (film: Film) => void;
}

export default function HeroSection({
  films,
  onPlay,
  onMoreInfo,
}: HeroSectionProps) {
  const feature = films[0];
  const [videoAvailable, setVideoAvailable] = useState(true);

  if (!feature) return null;

  return (
    <section
      id="top"
      className="relative flex min-h-[680px] w-full items-center overflow-hidden px-5 pb-16 pt-28 sm:min-h-[92vh] sm:px-8 sm:pt-24"
    >
      {/* Ambient backdrop from the featured film, heavily dimmed */}
      <div className="absolute inset-0 z-0">
        <video
          src={feature.videoSrc}
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
          onCanPlay={(event) => { event.currentTarget.play().catch(() => {}); }}
          onError={() => setVideoAvailable(false)}
          className="relative z-10 h-full w-full object-cover opacity-25"
        />
        {!videoAvailable && <div className="absolute inset-0 z-0 flex items-center justify-center bg-reel/80 font-body text-sm text-ash">Video belum tersedia</div>}
        <div className="absolute inset-0 bg-gradient-to-r from-void via-void/85 to-void/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-void via-transparent to-void/60" />
      </div>

      <div className="relative z-10 w-full max-w-xl">
          <p className="mb-4 font-body text-sm tracking-[0.3em] text-gold/80">
          {feature.category.toUpperCase()} · {feature.year}{feature.runtime && ` · ${feature.runtime}`}
        </p>
        <h2 className="text-balance font-display text-4xl font-medium leading-[1.02] text-bone sm:text-6xl">
          {feature.title}
        </h2>
        <p className="mt-3 font-display text-lg text-gold-soft/90">
          {feature.tagline}
        </p>
        <p className="mt-5 max-w-md text-balance font-body text-base leading-relaxed text-ash">
          {feature.synopsis}
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            onClick={() => onPlay(feature)}
            className="flex items-center gap-2 rounded-md bg-gold px-6 py-3 font-display text-sm font-semibold text-void transition-transform duration-300 hover:scale-[1.03]"
          >
            <Play className="h-4 w-4 fill-void" strokeWidth={0} />
            Watch Now
          </button>
          <button
            onClick={() => onMoreInfo(feature)}
            className="flex items-center gap-2 rounded-md border border-bone/20 bg-white/5 px-6 py-3 font-display text-sm font-medium text-bone transition-colors duration-300 hover:bg-white/10"
          >
            <Info className="h-4 w-4" />
            More Info
          </button>
        </div>
      </div>

    </section>
  );
}
