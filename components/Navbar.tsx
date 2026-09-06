"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bookmark, Film, LogOut, Search, UserCircle, Video } from "lucide-react";
import { categories } from "@/lib/data";

interface NavbarProps {
  activeCategory: string | null;
  onSelectCategory: (category: string | null) => void;
  onOpenWatchlist: () => void;
  searchQuery: string;
  onSearch: (query: string) => void;
  onOpenAuth: () => void;
  user: { email: string; username: string; usernameChangedAt?: string | null; role: "user" | "admin"; avatarUrl?: string | null; loginAt?: string } | null;
  onOpenAdmin: () => void;
  onOpenProfile: () => void;
  onLogout: () => void;
}

export default function Navbar({
  activeCategory,
  onSelectCategory,
  onOpenWatchlist,
  searchQuery,
  onSearch,
  onOpenAuth,
  user,
  onOpenAdmin,
  onOpenProfile,
  onLogout,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-500 ${
        scrolled ? "glass-panel border-b border-gold/10" : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-6 px-5 py-4 sm:px-8">
        <a
          href="#top"
          className="flex items-center gap-2 font-display text-lg font-semibold tracking-wide"
        >
          <img
            src="/favicon.svg"
            alt="Vivia logo"
            className="h-7 w-7 rounded-md shadow-[0_0_12px_rgba(201,162,75,0.45)]"
          />
          <span className="bg-gradient-to-br from-[#f6df91] via-[#c9a24b] to-[#8a6723] bg-clip-text font-semibold text-transparent">Vivia</span>
        </a>

        <nav className="hidden items-center gap-1 md:flex">
          {user ? <div className="flex items-center gap-2">
            <button onClick={onOpenProfile} aria-label="Open profile" className="flex items-center gap-2 text-left">
              {user.avatarUrl ? <img src={user.avatarUrl} alt="Foto profil" className="h-7 w-7 rounded-full object-cover" /> : <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold text-xs font-bold text-void">{user.email.slice(0, 1).toUpperCase()}</span>}
              <span className="hidden sm:block"><span className="block max-w-28 truncate font-body text-xs text-bone">{user.username}</span><span className="block font-body text-[10px] uppercase tracking-wide text-gold-soft">{user.role}</span></span>
            </button>
            <button onClick={onLogout} aria-label="Log out" title="Log out" className="rounded-full p-2 text-ash hover:bg-white/5 hover:text-bone"><LogOut className="h-4 w-4" /></button>
          </div> : <button onClick={onOpenAuth} aria-label="Open account" className="rounded-full p-2.5 text-ash transition-colors hover:bg-white/5 hover:text-bone"><UserCircle className="h-[1.125rem] w-[1.125rem]" /></button>}
          {user?.role === "admin" && <button onClick={onOpenAdmin} className="flex items-center gap-2 rounded-full bg-gold/15 px-3 py-2 font-body text-xs text-gold-soft hover:bg-gold/25"><Video className="h-4 w-4" /> Manage Films</button>}
          <button
            onClick={() => onSelectCategory(null)}
            className={`rounded-full px-4 py-2 font-body text-sm transition-colors ${
              activeCategory === null
                ? "bg-gold/15 text-gold-soft"
                : "text-ash hover:text-bone"
            }`}
          >
            All Films
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => onSelectCategory(cat)}
              className={`rounded-full px-4 py-2 font-body text-sm transition-colors ${
                activeCategory === cat
                  ? "bg-gold/15 text-gold-soft"
                  : "text-ash hover:text-bone"
              }`}
            >
              {cat}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {user && <div className="flex items-center gap-1 md:hidden">
            {user.avatarUrl ? <img src={user.avatarUrl} alt="Foto profil" className="h-7 w-7 rounded-full object-cover" /> : <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold text-xs font-bold text-void">{user.email.slice(0, 1).toUpperCase()}</span>}
            <span className="font-body text-[10px] uppercase tracking-wide text-gold-soft">{user.role}</span>
            {user.role === "admin" && <button onClick={onOpenAdmin} aria-label="Manage films" title="Manage films" className="rounded-full p-2 text-gold-soft"><Video className="h-4 w-4" /></button>}
            <button onClick={onLogout} aria-label="Log out" title="Log out" className="rounded-full p-2 text-ash"><LogOut className="h-4 w-4" /></button>
          </div>}
          <label className="hidden items-center gap-2 rounded-full border border-bone/15 bg-white/5 px-3 py-2 sm:flex">
            <Search className="h-[1.125rem] w-[1.125rem]" />
            <input value={searchQuery} onChange={(e) => onSearch(e.target.value)} placeholder="Search films" className="w-28 bg-transparent font-body text-xs text-bone outline-none placeholder:text-ash/70" />
          </label>
          <button
            onClick={onOpenWatchlist}
            aria-label="Open watchlist"
            className="relative rounded-full p-2.5 text-ash transition-colors hover:bg-white/5 hover:text-bone"
          >
            <Bookmark className="h-[1.125rem] w-[1.125rem]" />
          </button>
        </div>
      </div>
    </motion.header>
  );
}
