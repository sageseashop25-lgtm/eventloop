import { copyFileSync, mkdirSync, existsSync, rmSync, readdirSync } from 'fs';
import { join } from 'path';

const src = join(process.cwd(), 'index.html');
const distDir = join(process.cwd(), 'dist');
const dest = join(distDir, 'index.html');

// Create dist if needed
if (!existsSync(distDir)) {
  mkdirSync(distDir, { recursive: true });
}

// Clean old dist contents (simple unlink, no trash binary)
if (existsSync(distDir)) {
  for (const file of readdirSync(distDir)) {
    try { rmSync(join(distDir, file), { recursive: true, force: true }); } catch (e) {}
  }
}

// Copy index.html untouched
if (existsSync(src)) {
  copyFileSync(src, dest);
  console.log('✓ Copied index.html to dist/ (untouched)');
} else {
  console.error('✗ index.html not found');
  process.exit(1);
}
