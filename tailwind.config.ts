import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#F7F1E3",
        parchment: "#EFE6CF",
        forest: {
          DEFAULT: "#16301F",
          mid: "#1E4A2E",
          soft: "#557C3E",
        },
        moss: "#7FA653",
        amber: {
          warm: "#E8983A",
          deep: "#C97A1B",
        },
        terracotta: "#C2603E",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        body: ["var(--font-body)", "ui-sans-serif", "sans-serif"],
      },
      boxShadow: {
        badge: "4px 4px 0 0 rgba(22, 48, 31, 0.85)",
        "badge-sm": "2px 2px 0 0 rgba(22, 48, 31, 0.85)",
      },
    },
  },
  plugins: [],
};

export default config;
