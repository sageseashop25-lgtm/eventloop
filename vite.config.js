import { defineConfig } from 'vite'
import { copyFileSync, existsSync } from 'fs'
import { join } from 'path'

// EventLoop — single-file HTML prototype (no React build needed)
// Plugin: copies index.html to dist/ untouched after Vite build
function copyRawHtml() {
  return {
    name: 'copy-raw-html',
    closeBundle() {
      const src = join(process.cwd(), 'index.html')
      const dest = join(process.cwd(), 'dist', 'index.html')
      if (existsSync(src)) {
        copyFileSync(src, dest)
        console.log('✓ Copied index.html to dist/ (untouched, 224KB)')
      }
    }
  }
}

export default defineConfig({
  server: { port: 5173, open: true },
  plugins: [copyRawHtml()],
  build: {
    outDir: 'dist',
  },
})
