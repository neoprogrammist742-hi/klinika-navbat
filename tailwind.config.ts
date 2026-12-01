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
        canvas: "#F7F6F2",
        surface: "#FFFFFF",
        subtle: "#F1EFE9",
        border: "#E5E3DC",
        ink: {
          DEFAULT: "#14191D",
          muted: "#5B646B",
          faint: "#8A9299",
        },
        clinic: {
          DEFAULT: "#0D5C54",
          hover: "#094740",
          soft: "#E8F3F1",
          ring: "#99CFC9",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
