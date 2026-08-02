import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Percorsi relativi negli URL degli asset: l'app è pubblicata su GitHub Pages
  // sotto /S-C/, quindi i path assoluti "/assets/..." darebbero 404 (schermata bianca).
  base: "./",
  plugins: [react()],
  test: {
    // I test .jsx renderizzano componenti e richiedono il DOM (localStorage, document);
    // i test .js girano nell'ambiente node di default. Il pragma @vitest-environment
    // nel file NON vince su environmentMatchGlobs: i .js che usano localStorage vanno
    // elencati qui esplicitamente.
    environmentMatchGlobs: [
      ["**/*.test.jsx", "jsdom"],
      ["**/restore_rollback.test.js", "jsdom"],
    ],
  },
  build: {
    rollupOptions: {
      output: {
        entryFileNames: "assets/index.js",
        chunkFileNames: "assets/index.js",
        assetFileNames: "assets/index.[ext]",
      },
    },
  },
});
