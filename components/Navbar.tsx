"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bookmark, Film, LogOut, Menu, Search, UserCircle, Video, X } from "lucide-react";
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
  const [mobileOpen, setMobileOpen] = useState(false);

  const selectCategory = (category: string | null) => {
    onSelectCategory(category);
    setMobileOpen(false);
  };

  const handleMobileAction = (action: () => void) => {
    action();
    setMobileOpen(false);
  };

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
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:gap-6 sm:px-8 sm:py-4">
        {/* LOGO UTAMA VIVIA */}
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

        {/* TAMPILAN NAVIGASI UTAMA (KHUSUS DESKTOP / LAPTOP) */}
        <nav className="hidden items-center gap-1 lg:flex">
          {user ? (
            <div className="flex items-center gap-2">
              <button onClick={onOpenProfile} aria-label="Open profile" className="flex items-center gap-2 text-left">
                {user.avatarUrl ? <img src={user.avatarUrl} alt="Foto profil" className="h-7 w-7 rounded-full object-cover" /> : <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold text-xs font-bold text-void">{user.email.slice(0, 1).toUpperCase()}</span>}
                <span className="hidden sm:block"><span className="block max-w-28 truncate font-body text-xs text-bone">{user.username}</span><span className="block font-body text-[10px] uppercase tracking-wide text-gold-soft">{user.role}</span></span>
              </button>
              <button onClick={onLogout} aria-label="Log out" title="Log out" className="rounded-full p-2 text-ash hover:bg-white/5 hover:text-bone"><LogOut className="h-4 w-4" /></button>
            </div>
          ) : (
            <button onClick={onOpenAuth} aria-label="Open account" className="rounded-full p-2.5 text-ash transition-colors hover:bg-white/5 hover:text-bone"><UserCircle className="h-[1.125rem] w-[1.125rem]" /></button>
          )}
          {user?.role === "admin" && <button onClick={onOpenAdmin} className="flex items-center gap-2 rounded-full bg-gold/15 px-3 py-2 font-body text-xs text-gold-soft hover:bg-gold/25"><Video className="h-4 w-4" /> Manage Films</button>}
          <button
            onClick={() => selectCategory(null)}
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
              onClick={() => selectCategory(cat)}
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

        {/* TAMPILAN PANEL KANAN (AKSES SEJATIK SEARCH BAR & MENU BUTTON) */}
        <div className="flex items-center gap-1 sm:gap-2">
          <label className="hidden items-center gap-2 rounded-full border border-bone/15 bg-white/5 px-3 py-2 md:flex">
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
          <button
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="rounded-full p-2.5 text-ash transition-colors hover:bg-white/5 hover:text-bone lg:hidden"
          >
            {mobileOpen ? <X className="h-[1.125rem] w-[1.125rem]" /> : <Menu className="h-[1.125rem] w-[1.125rem]" />}
          </button>
        </div>

        {/* AREA MENU EXPANDED DROP-DOWN (KHUSUS MOBILE SMARTPHONE / HP) */}
        {mobileOpen && (
          <div className="order-3 basis-full border-t border-gold/10 pb-4 pt-3 lg:hidden">
            {/* Search Bar Mobile */}
            <label className="flex items-center gap-2 rounded-md border border-bone/15 bg-white/5 px-3 py-2">
              <Search className="h-4 w-4 shrink-0 text-ash" />
              <input value={searchQuery} onChange={(event) => onSearch(event.target.value)} placeholder="Search films" className="min-w-0 flex-1 bg-transparent font-body text-sm text-bone outline-none placeholder:text-ash/70" />
            </label>

            {/* Bagian Akun Khusus Mobile Dropdown */}
            <div className="mt-4 flex items-center justify-between rounded-md bg-white/5 px-3 py-3 border border-bone/5">
              {user ? (
                <>
                  <button onClick={() => handleMobileAction(onOpenProfile)} className="flex items-center gap-3 text-left">
                    {user.avatarUrl ? <img src={user.avatarUrl} alt="Foto profil" className="h-8 w-8 rounded-full object-cover" /> : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-xs font-bold text-void">{user.email.slice(0, 1).toUpperCase()}</span>}
                    <div>
                      <span className="block max-w-40 truncate font-body text-sm font-medium text-bone">{user.username}</span>
                      <span className="block font-body text-[10px] uppercase tracking-wider text-gold-soft">{user.role}</span>
                    </div>
                  </button>
                  <div className="flex items-center gap-1">
                    {user.role === "admin" && (
                      <button onClick={() => handleMobileAction(onOpenAdmin)} aria-label="Manage films" title="Manage films" className="rounded-full p-2 bg-gold/15 text-gold-soft hover:bg-gold/25 transition-colors">
                        <Video className="h-4 w-4" />
                      </button>
                    )}
                    <button onClick={() => handleMobileAction(onLogout)} aria-label="Log out" title="Log out" className="rounded-full p-2 text-ash hover:text-bone transition-colors">
                      <LogOut className="h-4 w-4" />
                    </button>
                  </div>
                </>
              ) : (
                <button onClick={() => handleMobileAction(onOpenAuth)} className="flex w-full items-center justify-center gap-2 rounded-md bg-gold/15 py-2 font-body text-sm font-medium text-gold-soft hover:bg-gold/25 transition-colors">
                  <UserCircle className="h-4 w-4" /> Login / Masuk Akun
                </button>
              )}
            </div>

            {/* Menu Navigasi Kategori Film */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
              <button onClick={() => selectCategory(null)} className={`rounded-md px-3 py-2 text-left font-body text-xs transition-colors ${activeCategory === null ? "bg-gold/15 text-gold-soft" : "text-ash hover:bg-white/5 hover:text-bone"}`}>All Films</button>
              {categories.map((cat) => (
                <button key={cat} onClick={() => selectCategory(cat)} className={`rounded-md px-3 py-2 text-left font-body text-xs transition-colors ${activeCategory === cat ? "bg-gold/15 text-gold-soft" : "text-ash hover:bg-white/5 hover:text-bone"}`}>{cat}</button>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.header>
  );
}
