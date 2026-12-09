import { defineConfig } from 'vite'

// EventLoop — single-file HTML prototype
// Vite is only used as dev server. Build copies index.html to dist/ via copy-html.js (postbuild script).
export default defineConfig({
  server: { port: 5173, open: true },
  build: {
    outDir: 'dist',
    // Don't let Vite empty the dir — the trash binary times out in some environments
    emptyOutDir: false,
  },
})
