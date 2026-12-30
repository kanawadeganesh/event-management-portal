import process from "node:process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
const target = process.env.API_PROXY_TARGET || "http://127.0.0.1:4000";
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": { target, changeOrigin: true },
      "/socket.io": { target, ws: true },
    },
  },
});
