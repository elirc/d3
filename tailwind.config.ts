import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#0b1020",
        foreground: "#f1f5f9",
        accent: {
          50: "#edf2ff",
          100: "#dbe2ff",
          200: "#b7c6ff",
          500: "#5561ff",
          700: "#3543f5"
        }
      },
      fontFamily: {
        display: ["'Cal Sans'", "ui-sans-serif", "system-ui"],
        body: ["'Inter Tight'", "ui-sans-serif", "system-ui"]
      },
      boxShadow: {
        panel: "0 24px 45px -35px rgba(15, 23, 42, 0.85)"
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        },
        "grain": {
          "0%": { backgroundPosition: "0 0" },
          "100%": { backgroundPosition: "50px 50px" }
        }
      },
      animation: {
        "fade-up": "fade-up 180ms ease-out",
        "grain": "grain 20s linear infinite"
      }
    }
  },
  plugins: []
};

export default config;
