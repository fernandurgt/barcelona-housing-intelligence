import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Base path is configurable for GitHub Pages project sites
// (e.g. VITE_BASE_PATH=/barcelona-housing-intelligence/). Local dev and
// Docker keep the default root base.
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || "/",
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:8080",
    },
  },
});
