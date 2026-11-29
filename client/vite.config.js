import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// in development, send /api and socket.io requests to the backend
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5000",
      "/socket.io": {
        target: "http://localhost:5000",
        ws: true,
      },
    },
  },
});
