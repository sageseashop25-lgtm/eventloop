import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// EventLoop — React 18 + Vite SPA, deployed to Cloudflare Pages.
// `functions/` holds Cloudflare Pages Functions (serverless API) and is
// deployed alongside the static bundle, so it must NOT be treated as source.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, open: true },
  build: {
    outDir: 'dist',
    // `emptyOutDir` is disabled on purpose: Vite's own cleanup shells out to a
    // trash binary that times out in the CodeBuddy sandbox. `npm run build`
    // runs `scripts/clean-dist.js` first, which removes dist/ with plain fs.
    emptyOutDir: false,
  },
})
