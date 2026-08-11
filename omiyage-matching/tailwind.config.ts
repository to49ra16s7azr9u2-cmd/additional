import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#FF8A00",
          50: "#FFF4E5",
          100: "#FFE7CC",
          400: "#FFA33D",
          500: "#FF8A00",
          600: "#E67A00",
          700: "#CC6D00",
        },
        accent: {
          DEFAULT: "#2ECC71",
          50: "#EAFAF1",
          100: "#D4F5E1",
          400: "#4FDD8C",
          500: "#2ECC71",
          600: "#27AE60",
        },
        base: {
          DEFAULT: "#FAF9F6",
        },
      },
      borderRadius: {
        card: "20px",
      },
      boxShadow: {
        soft: "0 8px 24px -4px rgba(255, 138, 0, 0.12), 0 2px 8px -2px rgba(0,0,0,0.06)",
        softlg: "0 16px 40px -8px rgba(46, 204, 113, 0.15), 0 4px 12px -2px rgba(0,0,0,0.08)",
      },
      fontFamily: {
        sans: ["'M PLUS Rounded 1c'", "'Hiragino Maru Gothic ProN'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
