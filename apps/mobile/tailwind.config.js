/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0f111a",
        surface: "#1a1c29",
        surfaceLight: "#26293d",
        primary: "#e94560",
        primaryDark: "#c7334c",
        secondary: "#4ecca3",
        accent: "#f39c12",
        text: "#f8f9fa",
        textMuted: "#8e95a5",
        border: "#2d3248",
      },
    },
  },
  plugins: [],
};
