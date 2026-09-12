"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Film } from "@/lib/types";
import MovieCard from "./MovieCard";

interface MovieSliderProps {
  title: string;
  films: Film[];
  onPlay: (film: Film) => void;
  onMoreInfo: (film: Film) => void;
  isWatchlisted: (id: string) => boolean;
  onToggleWatchlist: (id: string) => void;
}

export default function MovieSlider({
  title,
  films,
  onPlay,
  onMoreInfo,
  isWatchlisted,
  onToggleWatchlist,
}: MovieSliderProps) {
  const [page, setPage] = useState(0);
  const [dynamicPageSize, setDynamicPageSize] = useState(3);

  // Mengatur ukuran pembagian halaman (pageSize) secara dinamis berdasarkan lebar layar browser
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 640) {
        setDynamicPageSize(1); // Layar Mobile HP: 1 Film per baris halaman
      } else if (window.innerWidth < 1024) {
        setDynamicPageSize(2); // Layar Tablet: 2 Film per baris halaman
      } else {
        setDynamicPageSize(3); // Layar Desktop/Laptop: 3 Film per baris halaman
      }
    };

    // Jalankan sekali saat komponen pertama kali dimuat
    handleResize();

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Mengembalikan halaman ke posisi awal (Halaman 1 / Indeks 0) jika daftar film atau kategori berubah
  useEffect(() => {
    setPage(0);
  }, [films, title]);

  if (films.length === 0) return null;

  const totalPages = Math.max(1, Math.ceil(films.length / dynamicPageSize));

  return (
    <section className="group/rail relative py-6">
      <div className="mb-3 flex items-center justify-between px-5 sm:px-8">
        <h3 className="font-display text-xl font-medium text-bone">
          {title}
        </h3>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage((current) => Math.max(0, current - 1))}
            aria-label="Scroll left"
            className="rounded-full border border-celluloid p-1.5 text-ash transition-colors hover:text-gold disabled:opacity-30"
            disabled={page === 0}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))}
            aria-label="Scroll right"
            className="rounded-full border border-celluloid p-1.5 text-ash transition-colors hover:text-gold disabled:opacity-30"
            disabled={page >= totalPages - 1}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex items-start gap-5 px-5 pb-4 pt-6 sm:px-8">
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {films.slice(page * dynamicPageSize, (page + 1) * dynamicPageSize).map((film) => (
            <div key={film.id} className="min-w-0">
              <MovieCard
                film={film}
                onPlay={onPlay}
                onMoreInfo={onMoreInfo}
                isWatchlisted={isWatchlisted(film.id)}
                onToggleWatchlist={onToggleWatchlist}
              />
            </div>
          ))}
        </div>
        <div className="hidden shrink-0 flex-col items-center gap-2 pt-10 text-xs text-ash sm:flex">
          <span>{page + 1} / {totalPages}</span>
          <div className="h-16 w-px bg-gold/30" />
          <span className="[writing-mode:vertical-rl] tracking-[0.2em]">PAGES</span>
        </div>
      </div>
    </section>
  );
}
