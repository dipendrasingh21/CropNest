const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: token("bg"),
        surface: token("surface"),
        surface2: token("surface-2"),
        ink: token("ink"),
        muted: token("muted"),
        line: token("line"),
        brand: token("brand"),
        brandInk: token("brand-ink"),
        mint: token("mint"),
        mintStrong: token("mint-strong"),
        accent: token("accent"),
        accentSoft: token("accent-soft"),
        onAccent: token("on-accent"),
        success: token("success"),
        warning: token("warning"),
        danger: token("danger"),
        info: token("info"),
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgb(21 35 28 / 0.04), 0 10px 30px -18px rgb(21 35 28 / 0.25)",
        lift: "0 18px 40px -22px rgb(15 40 31 / 0.45)",
        sheet: "0 -18px 50px -20px rgb(10 25 18 / 0.35)",
      },
      borderRadius: {
        card: "1.5rem",
        sheet: "1.75rem",
      },
    },
  },
  plugins: [],
};
