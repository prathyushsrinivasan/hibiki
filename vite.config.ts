import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith("/src/frequency-pack.json")) return "frequency-pack";
          if (id.endsWith("/src/optional-pack-catalogue.json")) return "optional-pack-catalogue";
        },
      },
    },
  },
});
