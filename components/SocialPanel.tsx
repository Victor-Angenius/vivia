"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, MessageCircle, Send, Star, X } from "lucide-react";
import clsx from "clsx";
import { Film } from "@/lib/types";
import { useEngagement } from "@/lib/hooks/useEngagement";
import { useWatchlist } from "@/lib/hooks/useWatchlist";

interface SocialPanelProps {
  film: Film;
  open: boolean;
  onClose: () => void;
}

function timeAgo(ts: number) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

/** Little burst of heart particles fired on each like tap. */
function PanelContent({ film }: { film: Film }) {
  const { state, addComment, setRating } = useEngagement(film.dbId || film.id);
  const { isWatchlisted, toggle } = useWatchlist();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [ratingBusy, setRatingBusy] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setError("");
    try {
      await addComment(trimmed);
      setDraft("");
    } catch {
      setError("Komentar gagal dikirim. Silakan coba lagi.");
    }
  };

  const handleRating = async (value: number) => {
    setError("");
    setRatingBusy(true);
    try {
      await setRating(value);
    } catch {
      setError("Rating gagal disimpan. Pastikan sudah login.");
    } finally {
      setRatingBusy(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-gold/10 px-5 py-4">
        <div className="flex items-center gap-2 rounded-full border border-bone/15 px-4 py-2">
          <span className="font-body text-sm text-ash">Rate</span>
          {Array.from({ length: 5 }, (_, index) => {
            const value = index + 1;
            return <button type="button" key={value} onClick={() => handleRating(value)} disabled={ratingBusy} aria-label={`Rate ${value} stars`}><Star className={clsx("h-4 w-4", value <= state.userRating ? "fill-gold text-gold" : "text-ash")} /></button>;
          })}
        </div>

        <button
          onClick={() => toggle(film.id)}
          aria-pressed={isWatchlisted(film.id)}
          className={clsx(
            "flex items-center gap-2 rounded-full border px-4 py-2 font-body text-sm transition-colors",
            isWatchlisted(film.id)
              ? "border-gold/60 bg-gold/15 text-gold-soft"
              : "border-bone/15 text-ash hover:text-bone"
          )}
        >
          <Bookmark
            className={clsx(
              "h-4 w-4",
              isWatchlisted(film.id) && "fill-current"
            )}
          />
          {isWatchlisted(film.id) ? "Saved" : "Watchlist"}
        </button>
      </div>

      <div className="flex items-center gap-2 px-5 pt-4 text-ash">
        <MessageCircle className="h-4 w-4" />
        <span className="font-body text-sm">
          {state.comments.length} comments
        </span>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {state.comments.map((c) => (
          <div key={c.id} className="flex gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold/15 font-display text-xs font-semibold text-gold-soft">
              {c.avatarUrl ? <img src={c.avatarUrl} alt={`Foto profil ${c.author}`} className="h-full w-full object-cover" /> : c.author.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <p className="font-body text-sm font-medium text-bone">
                  {c.author}
                </p>
                <p className="font-body text-xs text-ash/70">
                  {timeAgo(c.timestamp)}
                </p>
              </div>
              <p className="mt-0.5 text-balance font-body text-sm leading-relaxed text-ash">
                {c.text}
              </p>
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-gold/10 px-5 py-4"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a comment…"
          className="flex-1 rounded-full border border-bone/15 bg-white/5 px-4 py-2.5 font-body text-sm text-bone placeholder:text-ash/60 focus:border-gold/50"
          maxLength={280}
          onKeyDown={(e) => e.stopPropagation()}
        />
        <button
          type="submit"
          aria-label="Post comment"
          disabled={!draft.trim()}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-void transition-opacity disabled:opacity-30"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
      {error && <p className="px-5 pb-3 text-xs text-crimson-bright">{error}</p>}
    </div>
  );
}

export default function SocialPanel({ film, open, onClose }: SocialPanelProps) {
  return (
    <>
      {/* Desktop: fixed glass sidebar */}
      <AnimatePresence>
        {open && (
          <motion.aside
            initial={{ x: 360, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 360, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="glass-panel fixed right-0 top-0 z-[70] hidden h-full w-[380px] flex-col border-l border-gold/10 lg:flex"
          >
            <div className="flex items-center justify-between px-5 pt-5">
              <p className="font-display text-sm font-medium text-bone">
                {film.title}
              </p>
              <button
                onClick={onClose}
                aria-label="Close panel"
                className="rounded-full p-1.5 text-ash hover:bg-white/5 hover:text-bone"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <PanelContent film={film} />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile: native-app-style bottom sheet */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[70] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="absolute inset-0 bg-void/70"
              onClick={onClose}
              aria-hidden="true"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="glass-panel absolute inset-x-0 bottom-0 flex h-[75vh] flex-col rounded-t-2xl border-t border-gold/10"
            >
              <div className="flex justify-center pt-3">
                <div className="h-1 w-10 rounded-full bg-bone/20" />
              </div>
              <div className="flex items-center justify-between px-5 pt-3">
                <p className="font-display text-sm font-medium text-bone">
                  {film.title}
                </p>
                <button
                  onClick={onClose}
                  aria-label="Close panel"
                  className="rounded-full p-1.5 text-ash hover:bg-white/5 hover:text-bone"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <PanelContent film={film} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
