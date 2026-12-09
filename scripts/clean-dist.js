/**
 * Clean the dist/ output directory before a Vite build.
 *
 * Vite's built-in `emptyOutDir` shells out to a platform trash binary that
 * times out inside the CodeBuddy sandbox. This script removes dist/ with
 * plain fs calls (unlink per file, then rmdir), which the sandbox allows.
 *
 * If a file is locked the build still proceeds — Vite overwrites in place and
 * index.html is always regenerated, so a leftover asset can never break the app.
 */
import { readdirSync, unlinkSync, rmdirSync, existsSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';

const dist = resolve(process.cwd(), 'dist');

function rmTree(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    try {
      if (statSync(full).isDirectory()) rmTree(full);
      else unlinkSync(full);
    } catch {
      /* locked file — leave it, Vite will overwrite or ignore it */
    }
  }
  try {
    rmdirSync(dir);
  } catch {
    /* directory still in use — harmless */
  }
}

if (existsSync(dist)) {
  rmTree(dist);
  console.log(`clean-dist: dist/ ${existsSync(dist) ? 'partially cleaned' : 'removed'}`);
} else {
  console.log('clean-dist: dist/ already clean');
}
