import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Core cinematic palette — named tokens, not Tailwind defaults.
        void: "#08070A",       // deepest background
        reel: "#121014",       // panel / raised surface
        celluloid: "#1B181D",  // hairline borders, dividers
        gold: {
          DEFAULT: "#C9A24B",
          soft: "#E4C878",
          dim: "#8A7233",
        },
        crimson: {
          DEFAULT: "#8B1E2E",
          bright: "#B23A4D",
        },
        bone: "#F2EDE4",       // primary text
        ash: "#8F897E",        // muted text
      },
      fontFamily: {
        display: ["var(--font-space-grotesk)", "sans-serif"],
        body: ["var(--font-inter)", "sans-serif"],
      },
      aspectRatio: {
        cinema: "2.35 / 1",
      },
      boxShadow: {
        glow: "0 0 40px rgba(201, 162, 75, 0.25)",
        "glow-crimson": "0 0 40px rgba(139, 30, 46, 0.35)",
      },
      keyframes: {
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(201,162,75,0.45)" },
          "50%": { boxShadow: "0 0 0 18px rgba(201,162,75,0)" },
        },
        grain: {
          "0%, 100%": { transform: "translate(0,0)" },
          "10%": { transform: "translate(-2%,-3%)" },
          "30%": { transform: "translate(3%,2%)" },
          "50%": { transform: "translate(-1%,3%)" },
          "70%": { transform: "translate(2%,-2%)" },
          "90%": { transform: "translate(-3%,1%)" },
        },
      },
      animation: {
        pulseGlow: "pulseGlow 2.4s ease-out infinite",
        grain: "grain 1.2s steps(6) infinite",
      },
      transitionTimingFunction: {
        cinematic: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
