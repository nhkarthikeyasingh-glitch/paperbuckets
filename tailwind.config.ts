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
        paper: "#FFFFFF",
        ledger: "#F7F7F8",
        plate: "#FFFFFF",
        obsidian: "#0A0A0A",
        "obsidian-soft": "#171717",
        ink: "#0A0A0A",
        "ink-muted": "#52525B",
        rule: "#E4E4E7",
        "rule-strong": "#0A0A0A",
        vermilion: "#E4002B",
        "vermilion-soft": "#FDECEF",
        teal: "#15803D",
        "teal-soft": "#ECFDF3",
        cobalt: "#002FA7",
        ochre: "#B45309",
        plum: "#52525B",
        olive: "#15803D",
      },
      fontFamily: {
        display: ["var(--font-sans)", "Helvetica Neue", "Arial", "sans-serif"],
        sans: ["var(--font-sans)", "Helvetica Neue", "Arial", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        none: "0px",
        xs: "0px",
        sm: "2px",
        DEFAULT: "0px",
      },
      maxWidth: {
        editorial: "88rem",
      },
    },
  },
  plugins: [],
};

export default config;
