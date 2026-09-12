"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import WelcomeGate from "./WelcomeGate";
import Navbar from "./Navbar";
import HeroSection from "./HeroSection";
import MovieSlider from "./MovieSlider";
import VideoPlayer from "./VideoPlayer";
import DetailModal from "./DetailModal";
import WatchlistPanel from "./WatchlistPanel";
import AuthPanel from "./AuthPanel";
import ProfilePanel from "./ProfilePanel";
import { categories } from "@/lib/data";
import { Film } from "@/lib/types";
import { useWatchlist, WatchlistProvider } from "@/lib/hooks/useWatchlist";

const GATE_SEEN_KEY = "vivia-gate-seen";
const FILMS_UPDATED_KEY = "vivia-films-updated";

function CinemaAppContent() {
  const [showGate, setShowGate] = useState(true);
  const [checkedStorage, setCheckedStorage] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [playingFilm, setPlayingFilm] = useState<Film | null>(null);
  const [detailFilm, setDetailFilm] = useState<Film | null>(null);
  const [watchlistOpen, setWatchlistOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [authOpen, setAuthOpen] = useState(false);
  const [user, setUser] = useState<{ email: string; username: string; usernameChangedAt?: string | null; role: "user" | "admin"; avatarUrl?: string | null; loginAt?: string } | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [uploadedFilms, setUploadedFilms] = useState<Film[]>([]);

  const { ids, isWatchlisted, toggle, setAccount } = useWatchlist();

  // Only show the full cinematic gate on a visitor's first load this session.
  useEffect(() => {
    const seen = sessionStorage.getItem(GATE_SEEN_KEY);
    if (seen) setShowGate(false);
    setCheckedStorage(true);
  }, []);

  useEffect(() => { fetch("/api/auth").then((response) => response.json()).then((data) => { setUser(data.user); setAccount(data.user?.email ?? null); }).catch(() => {}); }, [setAccount]);
  useEffect(() => {
    const loadFilms = async () => {
      const response = await fetch("/api/films?public=1", { cache: "no-store" });
      if (!response.ok) {
        if (response.status === 503) console.warn("Vivia Cinema: database belum tersambung.");
        return;
      }
      const data = await response.json();
      setUploadedFilms((data.films ?? []).map((film: { id: number; title: string; description: string; category: Film["category"]; creatorName?: string; releaseDate?: string; videoPath: string; thumbnailUrl?: string | null; runtimeSeconds?: number; createdAt: string }) => ({
        id: `uploaded-${film.id}`,
        dbId: film.id, // Menyimpan ID Angka asli dari TiDB Cloud untuk operasi API Komentar/Rating
        title: film.title,
        tagline: "A new addition to the Vivia collection.",
        synopsis: film.description,
        year: film.releaseDate ? new Date(`${film.releaseDate.slice(0, 10)}T00:00:00`).getFullYear() : new Date(film.createdAt).getFullYear(),
        releaseDate: film.releaseDate,
        runtime: film.runtimeSeconds ? `${Math.floor(film.runtimeSeconds / 60)}:${String(film.runtimeSeconds % 60).padStart(2, "0")}` : "Belum tersedia",
        createdAt: film.createdAt,
        director: film.creatorName || "Vivia Cinema",
        category: film.category,
        genres: [film.category],
        videoSrc: film.videoPath,
        thumbnailUrl: film.thumbnailUrl,
      })));
    };

    const refreshFilms = () => { void loadFilms().catch(() => {}); };
    const onStorage = (event: StorageEvent) => {
      if (event.key === FILMS_UPDATED_KEY) refreshFilms();
    };
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(FILMS_UPDATED_KEY) : null;
    channel?.addEventListener("message", refreshFilms);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", refreshFilms);
    document.addEventListener("visibilitychange", refreshFilms);
    void loadFilms().catch(() => {});

    return () => {
      channel?.removeEventListener("message", refreshFilms);
      channel?.close();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", refreshFilms);
      document.removeEventListener("visibilitychange", refreshFilms);
    };
  }, []);

  const handleEnter = () => {
    sessionStorage.setItem(GATE_SEEN_KEY, "true");
    setShowGate(false);
  };

  const allFilms = uploadedFilms;
  const featured = uploadedFilms.length > 0 ? [uploadedFilms[0]] : [];
  const visibleFilms = activeCategory
    ? allFilms.filter((film) => film.category === activeCategory)
    : allFilms;
  const searchedFilms = visibleFilms.filter((film) =>
    `${film.title} ${film.tagline} ${film.genres.join(" ")}`.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const watchlistFilms = allFilms.filter((f) => ids.includes(f.id));

  const handlePlay = (film: Film) => {
    setDetailFilm(null);
    setPlayingFilm(film);
  };

  const handleAuthenticated = (nextUser: { email: string; username: string; usernameChangedAt?: string | null; role: "user" | "admin"; avatarUrl?: string | null }) => {
    setAccount(nextUser.email);
    setUser(nextUser);
    setAuthOpen(false);
  };

  const handleAvatarChange = (avatarUrl: string | null) => {
    setUser((currentUser) => currentUser ? { ...currentUser, avatarUrl } : currentUser);
  };

  const handleUsernameChange = (username: string, usernameChangedAt: string) => {
    setUser((currentUser) => currentUser ? { ...currentUser, username, usernameChangedAt } : currentUser);
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth", { method: "DELETE" });
    } finally {
      setAccount(null);
      setUser(null);
      setProfileOpen(false);
      setDetailFilm(null);
      setPlayingFilm(null);
      setWatchlistOpen(false);
    }
  };

  if (!checkedStorage) return null;

  return (
    <>
      <AnimatePresence>
        {showGate && <WelcomeGate onEnter={handleEnter} />}
      </AnimatePresence>

      {!showGate && (
        <div className="min-h-screen">
          <Navbar
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
            onOpenWatchlist={() => setWatchlistOpen(true)}
            searchQuery={searchQuery}
            onSearch={setSearchQuery}
            onOpenAuth={() => setAuthOpen(true)}
            user={user}
            onOpenAdmin={() => window.location.assign("/admin")}
            onOpenProfile={() => setProfileOpen(true)}
            onLogout={handleLogout}
          />

          <HeroSection
            films={featured}
            onPlay={handlePlay}
            onMoreInfo={setDetailFilm}
          />
          <section className="border-y border-gold/10 bg-reel/60 px-5 py-16 sm:px-8"><div className="mx-auto max-w-3xl"><p className="font-body text-xs tracking-[0.3em] text-gold">ABOUT VIVIA CINEMA</p><h2 className="mt-3 font-display text-3xl text-bone">A home for films that stay with you.</h2><p className="mt-4 max-w-2xl font-body leading-relaxed text-ash">Vivia Cinema adalah tempat noton streaming untuk kategori film seperti feature, short, documentary, dan karya eksperimental. Kami mempertemukan cerita personal dengan pengalaman menonton yang intim, tenang, dan mudah diakses.</p></div></section>

          <main className="relative z-10 -mt-8 pb-24">
            {activeCategory ? (
              <MovieSlider
                title={activeCategory}
                films={searchedFilms}
                onPlay={handlePlay}
                onMoreInfo={setDetailFilm}
                isWatchlisted={isWatchlisted}
                onToggleWatchlist={toggle}
              />
            ) : (
              <>
                {categories.map((cat) => (
                  <MovieSlider
                    key={cat}
                    title={cat === "Feature" ? "Features" : `${cat}s`}
                    films={allFilms.filter((film) => film.category === cat && `${film.title} ${film.tagline} ${film.genres.join(" ")}`.toLowerCase().includes(searchQuery.toLowerCase()))}
                    onPlay={handlePlay}
                    onMoreInfo={setDetailFilm}
                    isWatchlisted={isWatchlisted}
                    onToggleWatchlist={toggle}
                  />
                ))}
              </>
            )}
          </main>

          <footer className="border-t border-celluloid px-5 py-10 text-center sm:px-8">
            <p className="font-body text-xs text-ash/60">
              Vivia Cinema - all works &copy; 2026 their respective
              creators.
            </p>
          </footer>
        </div>
      )}

      <AnimatePresence>
        {authOpen && <AuthPanel onClose={() => setAuthOpen(false)} onAuthenticated={handleAuthenticated} />}
      </AnimatePresence>
      {profileOpen && user && <ProfilePanel user={user} onClose={() => setProfileOpen(false)} onLogout={handleLogout} onAvatarChange={handleAvatarChange} onUsernameChange={handleUsernameChange} />}
      <AnimatePresence>
        {detailFilm && (
          <DetailModal
            film={detailFilm}
            onClose={() => setDetailFilm(null)}
            onPlay={handlePlay}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {watchlistOpen && (
          <WatchlistPanel
            films={watchlistFilms}
            onClose={() => setWatchlistOpen(false)}
            onPlay={handlePlay}
            onRemove={toggle}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {playingFilm && (
          <VideoPlayer film={playingFilm} onClose={() => setPlayingFilm(null)} />
        )}
      </AnimatePresence>
    </>
  );
}

export default function CinemaApp() {
  return <WatchlistProvider><CinemaAppContent /></WatchlistProvider>;
}
