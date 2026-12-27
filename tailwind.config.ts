import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class", '[data-theme="dark"]'],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "var(--pb-bg)",
        ledger: "var(--pb-bg-2)",
        plate: "var(--pb-surface)",
        obsidian: "var(--pb-obsidian)",
        "obsidian-soft": "var(--pb-obsidian-soft)",
        ink: "var(--pb-ink)",
        "ink-muted": "var(--pb-mute)",
        rule: "var(--pb-line)",
        "rule-strong": "var(--pb-line-strong)",
        vermilion: "var(--pb-accent)",
        "vermilion-soft": "var(--pb-accent-soft)",
        teal: "var(--pb-mint)",
        "teal-soft": "var(--pb-mint-soft)",
        cobalt: "var(--pb-cyan)",
        ochre: "var(--pb-warn)",
        plum: "var(--pb-mute)",
        olive: "var(--pb-mint)",
      },
      fontFamily: {
        display: ["var(--pb-font-display)", "Space Grotesk", "Inter", "sans-serif"],
        sans: ["var(--pb-font-sans)", "Inter", "system-ui", "sans-serif"],
        mono: ["var(--pb-font-mono)", "JetBrains Mono", "ui-monospace", "monospace"],
      },
      borderRadius: {
        none: "0px",
        xs: "4px",
        sm: "8px",
        DEFAULT: "12px",
        lg: "16px",
        xl: "20px",
        "2xl": "24px",
        full: "9999px",
      },
      maxWidth: {
        editorial: "82rem",
      },
    },
  },
  plugins: [],
};

export default config;
