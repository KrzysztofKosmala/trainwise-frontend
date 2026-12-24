import { defineConfig } from "vite";

export default defineConfig({
  server: {
    host: "localhost",
    port: 5173,
    strictPort: true,
    proxy: {
      "/api/": { target: "http://127.0.0.1:8084", changeOrigin: true },
      "/logout": { target: "http://127.0.0.1:8084", changeOrigin: true },
    },
  },
});
