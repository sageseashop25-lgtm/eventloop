import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'

// PostCSS is configured inline here (instead of a standalone postcss.config.js)
// so Vite loads it natively as ESM. This avoids the "app is not defined" error
// caused by PostCSS's CommonJS config loader.
export default defineConfig({
  plugins: [react()],
  css: {
    postcss: {
      plugins: [tailwindcss(), autoprefixer()],
    },
  },
  server: { port: 5173, open: true },
})
