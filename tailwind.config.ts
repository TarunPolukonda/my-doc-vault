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
        vault: {
          bg: "#0f1419",
          surface: "#1a2332",
          accent: "#25d366",
          accentDim: "#128c7e",
          text: "#e8ecf1",
          muted: "#8b9cb3",
        },
      },
    },
  },
  plugins: [],
};

export default config;