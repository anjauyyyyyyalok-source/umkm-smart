import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#EEF3FF",
          100: "#DCE5FF",
          200: "#C3D0FF",
          300: "#A8B8FF",
          400: "#8599FF",
          500: "#647CFF",
          600: "#4E66F5",
          700: "#3D51D8",
          800: "#3141AD",
          900: "#283585",
          950: "#17233F",
        },
        ink: {
          primary: "#17233F",
          secondary: "#71809B",
        },
        glass: {
          white: "rgba(255, 255, 255, 0.45)",
          border: "rgba(255, 255, 255, 0.65)",
        },
        status: {
          success: "#27B985",
          warning: "#F4B740",
          danger: "#F06B78",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
      },
      boxShadow: {
        glass: "0 10px 35px -10px rgba(23, 35, 63, 0.12), inset 0 1px 0 0 rgba(255, 255, 255, 0.78)",
        "glass-hover": "0 18px 42px -12px rgba(100, 124, 255, 0.22), inset 0 1px 0 0 rgba(255, 255, 255, 0.9)",
        "glass-dark": "0 12px 36px -10px rgba(0, 0, 0, 0.45), inset 0 1px 0 0 rgba(255, 255, 255, 0.14)",
        glow: "0 8px 24px -6px rgba(100, 124, 255, 0.5)",
      },
      borderRadius: {
        glass: "1.25rem",
      },
      keyframes: {
        "glass-in": {
          "0%": { opacity: "0", transform: "translateY(8px) scale(0.99)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "ambient-float": {
          "0%, 100%": { transform: "translate3d(0, 0, 0) scale(1)" },
          "50%": { transform: "translate3d(18px, -14px, 0) scale(1.04)" },
        },
      },
      animation: {
        "glass-in": "glass-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both",
        "ambient-float": "ambient-float 16s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
