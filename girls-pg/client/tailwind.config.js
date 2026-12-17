/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#2b2230",
        plum: { DEFAULT: "#5a2d5f", dark: "#431f47" },
        rose: { DEFAULT: "#c4476f", dark: "#a73a5c" },
        blush: "#fbeef2",
        sage: "#e4ece5",
      },
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
