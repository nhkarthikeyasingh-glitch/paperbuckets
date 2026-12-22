import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "var(--bg)",
        ledger: "var(--bg-alt)",
        plate: "var(--surface)",
        obsidian: "var(--obsidian)",
        "obsidian-soft": "var(--obsidian-soft)",
        ink: "var(--ink)",
        "ink-muted": "var(--ink-muted)",
        rule: "var(--border)",
        "rule-strong": "var(--border-strong)",
        vermilion: "var(--accent)",
        "vermilion-soft": "var(--accent-soft)",
        teal: "var(--accent-2)",
        "teal-soft": "var(--accent-2-soft)",
        cobalt: "#274C77",
        ochre: "#A46C18",
        plum: "#6B3A5B",
        olive: "#4E6230",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "Times New Roman", "serif"],
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        none: "0px",
        xs: "2px",
        sm: "4px",
        DEFAULT: "4px",
      },
      maxWidth: {
        editorial: "88rem",
      },
    },
  },
  plugins: [],
};

export default config;
