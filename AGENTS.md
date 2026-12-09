# EventLoop — Agent Guide

EventLoop is a shared-asset availability copilot for event rental businesses.
React 18 + Vite + Tailwind CSS + React Router v6. Deployed via Cloudflare Pages.

## Setup

```bash
npm install
```

No env files are needed for local dev. The app works without any API key.

## Dev server

```bash
npm run dev
```

Opens on http://localhost:5173. To run on a specific port:

```bash
npx vite --port <PORT>
```

## Validation

```bash
npm run build
```

This runs `vite build` then `node copy-html.js`. `copy-html.js` is a **post-build,
additive** step: it copies `code.html` → `dist/code.html` and `src/data/*.json` →
`dist/data/`. It must never overwrite `dist/index.html` (Vite's generated entry
point) and must never clean `dist/` — doing either breaks the deployed site.
There are no separate lint or typecheck scripts in this project. A successful
build is the gate.

## Software factory

`/factory run` builds every open GitHub issue labeled `factory` through intake → spec → build → gate → review → approve, one PR per issue.

State is in `factory/jobs/` (gitignored); `factory/bin/job` is its only writer. Checks: `factory/checks.sh`. Dashboard: `cd factory && python3 -m http.server`, then open http://localhost:8000/dashboard.html.

Each job works in its own git worktree, a full checkout of the repo at `.worktrees/` (gitignored). A tool run from the repo root that doesn't read `.gitignore` sees those copies too; exclude `.worktrees/` in its config.
