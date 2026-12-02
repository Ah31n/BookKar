import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#FBEEE8",
        deepgreen: "#034102",
        brand: "#FF5400",
        lime: "#D9FF3D",
        ink: "#111111",
        softpink: "#F9E2E1",
        wa: "#25D366",
      },
      fontFamily: {
        display: ["Anton", "Archivo Black", "Impact", "sans-serif"],
        display2: ["'Archivo Black'", "Anton", "Impact", "sans-serif"],
        sans: ["'Inter Tight'", "'Plus Jakarta Sans'", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl2: "16px",
      },
      boxShadow: {
        hard: "4px 4px 0 0 #111111",
        hardlg: "8px 8px 0 0 #111111",
        hardsm: "2px 2px 0 0 #111111",
        input: "0 0 0 4px rgba(255,84,0,0.15)",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        floaty: {
          "0%, 100%": { transform: "translateY(0) rotate(-2deg)" },
          "50%": { transform: "translateY(-10px) rotate(1deg)" },
        },
        floaty2: {
          "0%, 100%": { transform: "translateY(0) rotate(2deg)" },
          "50%": { transform: "translateY(-14px) rotate(-1deg)" },
        },
      },
      animation: {
        marquee: "marquee 22s linear infinite",
        floaty: "floaty 6s ease-in-out infinite",
        floaty2: "floaty2 7s ease-in-out infinite",
      },
    },
  },
  plugins: [animate],
} satisfies Config;
