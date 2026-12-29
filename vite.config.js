import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import coloriDelTema from "./strumenti/coloriDelTema.js";
import { readFileSync } from "node:fs";

// La versione che gira, per confrontarla con quella del service worker
const versione = readFileSync(new URL("./public/sw.js", import.meta.url), "utf8").match(/CACHE_VERSION = "(v\d+)"/)[1];

export default defineConfig({
  // Percorsi relativi negli URL degli asset: l'app è pubblicata su GitHub Pages
  // sotto /S-C/, quindi i path assoluti "/assets/..." darebbero 404 (schermata bianca).
  base: "./",
  define: { "import.meta.env.VERSIONE": JSON.stringify(versione) },
  plugins: [react({ babel: { plugins: [coloriDelTema] } })],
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
