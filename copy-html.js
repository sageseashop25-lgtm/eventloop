import { copyFileSync, mkdirSync, existsSync, rmSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

const src = join(process.cwd(), 'index.html');
const distDir = join(process.cwd(), 'dist');
const dest = join(distDir, 'index.html');

// Create dist if needed
if (!existsSync(distDir)) {
  mkdirSync(distDir, { recursive: true });
}

// Clean old dist contents
for (const file of readdirSync(distDir)) {
  try { rmSync(join(distDir, file), { recursive: true, force: true }); } catch (e) {}
}

// Copy index.html untouched to dist/
if (existsSync(src)) {
  copyFileSync(src, dest);
  const size = statSync(dest).size;
  console.log('Copied index.html to dist/index.html (' + size + ' bytes)');
} else {
  console.error('ERROR: index.html not found');
  process.exit(1);
}
