import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://api:3000",                      // Service-Name im Docker-Netz, NICHT localhost
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),  // /api abschneiden: /api/recipes -> /recipes
      },
    },
  },
});