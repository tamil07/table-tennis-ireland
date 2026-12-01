import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { clubStructuredData } from "./src/structured-data";
import { websiteSessions } from "./src/sessions";

function structuredData(): Plugin {
  return {
    name: "leeside-structured-data",
    transformIndexHtml() {
      return [
        {
          tag: "script",
          attrs: {
            id: "club-structured-data",
            type: "application/ld+json",
          },
          children: JSON.stringify(clubStructuredData(websiteSessions, [])),
          injectTo: "head",
        },
      ];
    },
  };
}

export default defineConfig({
  plugins: [structuredData(), react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) =>
          id.includes("/node_modules/@supabase/")
            ? "supabase"
            : id.includes("/node_modules/qrcode/") ||
                id.includes("/node_modules/pngjs/") ||
                id.includes("/node_modules/dijkstrajs/")
              ? "qr"
              : undefined,
      },
    },
  },
  server: { port: 4173 },
});
