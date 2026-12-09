import { defineConfig } from 'vite'

// EventLoop — single-file HTML prototype (no React build needed)
// Vite is only used as a dev server and static bundler.
export default defineConfig({
  server: { port: 5173, open: true },
  build: {
    outDir: 'dist',
    // Just copy index.html and public/ — no bundling needed
    copyPublicDir: true,
  },
})
