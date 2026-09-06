"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { heroBackgroundImage } from "@/lib/data";

interface WelcomeGateProps {
  onEnter: () => void;
}

const ZOOM_DURATION = 1.4; // seconds — camera push-in
const EXIT_DELAY_MS = ZOOM_DURATION * 1000 - 250; // start revealing the site just before the zoom finishes

export default function WelcomeGate({ onEnter }: WelcomeGateProps) {
  const [entering, setEntering] = useState(false);
  const ready = true;

  const handleEnter = () => {
    if (entering) return;
    setEntering(true);

    window.setTimeout(onEnter, EXIT_DELAY_MS);
  };

  return (
    <motion.div
      className="fixed inset-0 z-[100] overflow-hidden bg-void"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
        <motion.div
          className="absolute inset-0"
          animate={entering ? { scale: 1.35 } : { scale: 1 }}
          transition={{ duration: ZOOM_DURATION, ease: [0.16, 1, 0.3, 1] }}
        >
          <img className="h-full w-full object-cover" src={heroBackgroundImage} alt="" aria-hidden="true" />
        </motion.div>

        {/* Vignette + grain keep the loop from feeling like a raw stock clip */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(8,7,10,0.2),rgba(8,7,10,0.72)),radial-gradient(ellipse_at_center,transparent_20%,rgba(8,7,10,0.88)_100%)]" />
        <div className="grain-overlay animate-grain" />

        <motion.div
          className="relative z-10 flex h-full w-full flex-col items-center justify-center px-6 text-center"
          animate={entering ? { opacity: 0 } : { opacity: 1 }}
          transition={{ duration: 0.4 }}
        >
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: ready ? 1 : 0, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mb-7 flex items-center gap-3 font-body text-xs uppercase tracking-[0.35em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
          >
            <img
              src="/favicon.svg"
              alt="Vivia logo"
              className="h-10 w-10 rounded-lg shadow-[0_0_20px_rgba(201,162,75,0.55)]"
            />
            <span className="bg-gradient-to-br from-[#f6df91] via-[#c9a24b] to-[#8a6723] bg-clip-text font-semibold uppercase text-transparent">Vivia Cinema</span>
          </motion.div>

          <div className="mx-auto flex w-full max-w-2xl flex-col items-center rounded-2xl border border-[#8A7233]/80 bg-[#08070A]/35 px-6 py-8 text-center shadow-[0_0_40px_rgba(8,7,10,0.45)] backdrop-blur-[2px] sm:px-12 sm:py-10">
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: ready ? 1 : 0, y: 0 }}
            transition={{ duration: 0.9, delay: 0.35 }}
            className="bg-gradient-to-br from-[#f6df91] via-[#c9a24b] to-[#8a6723] bg-clip-text font-display text-6xl font-medium leading-[0.95] text-transparent drop-shadow-[0_3px_18px_rgba(0,0,0,0.95)] sm:text-8xl"
          >
            Vivia
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: ready ? 1 : 0, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="mx-auto mt-5 max-w-md text-center text-balance font-body text-base text-bone drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-lg"
          >
            Sebuah ruang sinema eksklusif yang dirancang untuk menghadirkan pengalaman menonton premium dan personal.
          </motion.p>

          <motion.button
            type="button"
            onClick={handleEnter}
            disabled={entering}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: ready ? 1 : 0, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7 }}
            className="group relative mx-auto mt-12 flex items-center justify-center gap-3 rounded-full border-2 border-gold-soft bg-void/80 px-9 py-4 text-center font-display text-base font-semibold tracking-wide text-gold-soft shadow-[0_0_24px_rgba(0,0,0,0.7)] transition-colors duration-300 hover:bg-gold/20 disabled:cursor-default"
          >
            <span className="absolute inset-0 rounded-full animate-pulseGlow" />
            <Play className="h-5 w-5 fill-gold-soft" strokeWidth={0} />
            <span>{entering ? "Entering the theater…" : "Enter Cinema"}</span>
          </motion.button>
          </div>

            {/* Removed sound-on notice */}
        </motion.div>
    </motion.div>
  );
}
