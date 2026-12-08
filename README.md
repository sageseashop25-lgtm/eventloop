# EventLoop — Shared-Asset Availability Copilot

> Every chair was accounted for. Every wedding is protected.

EventLoop helps wedding and event rental businesses track shared assets across venues, detect shortages, recommend safe transfers, and coordinate crew and drivers — all in real time.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start dev server (opens browser automatically)
npm run dev

# 3. Open http://localhost:5173
```

## Deploy to Cloudflare Pages

```bash
# 1. Build the project
npm run build

# 2. Output is in the dist/ folder
# 3. Deploy via Cloudflare Pages dashboard or CLI:
npx wrangler pages deploy dist
```

Or connect your GitHub repo to Cloudflare Pages:
- Build command: `npm run build`
- Output directory: `dist`
- The `public/_redirects` file ensures all routes serve `index.html` (SPA routing).

### Optional: Enable the AI Advisor

The Operations Advisor works without any API key (rule-based). To enable LLM-powered advice:

1. Get a free API key from [Groq](https://console.groq.com) (recommended) or any OpenAI-compatible provider.
2. In Cloudflare Pages dashboard → Settings → Environment Variables:
   - `LLM_API_KEY` = your API key
   - (optional) `LLM_API_URL` = custom endpoint
   - (optional) `LLM_MODEL` = model name (default: `llama-3.1-8b-instant`)
3. Redeploy.

If the key is missing or the call fails, the app silently uses the rule-based advisor. **The demo never breaks.**

## Features

### Three Demo Scenarios
1. **Saved Wedding** — 20 chair shortage, safe transfer from Venue A.
2. **Unsafe Transfer** — 20 table shortage, transfer blocked (would create new shortage).
3. **Missing Items** — Overdue linen crate + camera count mismatch, awaiting crew confirmation.

### Three Roles
- **Manager** (desktop dashboard) — scenario tabs, asset map, shortage alerts, transfer approval, Operations Advisor, 5G status, camera event log.
- **Crew** (mobile) — QR batch scan/confirm, camera detection with TensorFlow.js COCO-SSD.
- **Driver** (mobile) — task card with Accept / Report issue / Complete flow.

### AI Camera Detection
- TensorFlow.js COCO-SSD loaded from CDN (no backend needed).
- Detects chairs, draws boxes, compares count to expected batch.
- "Upload photo instead" and "Simulate detection" fallback buttons.
- Unknown objects shown as grey "not in inventory" — privacy by design.

### Operations Advisor
- Rule-based version always works (no API needed).
- Optional Cloudflare Pages Function (`functions/api/advise.js`) sends findings to an LLM.
- Shows Do / Don't lists sorted by severity.

## Tech Stack

- React 18 + Vite
- Tailwind CSS
- React Router v6
- TensorFlow.js COCO-SSD (CDN)
- Cloudflare Pages Functions (optional LLM)

## Project Structure

```
EventLoop/
├── public/_redirects              ← SPA routing for Cloudflare Pages
├── functions/api/advise.js        ← Optional LLM advisor (Cloudflare Pages Function)
├── src/
│   ├── data/scenarios.json        ← 3 demo scenarios
│   ├── logic/
│   │   ├── shortage.js            ← Shortage + safe transfer calculation
│   │   ├── audit.js               ← 6 finding types (shortage, unsafe, unscanned, etc.)
│   │   └── advisor.js             ← Rule-based do/don't templates
│   ├── state/AppContext.jsx       ← Shared state (scenario, role, task, camera events)
│   ├── components/                ← RoleSwitcher, LocationCard, AlertBanner, etc.
│   └── pages/
│       ├── Dashboard.jsx          ← Manager view
│       ├── CrewScan.jsx           ← Crew QR scan
│       ├── CameraCheck.jsx        ← Crew camera detection
│       └── DriverTask.jsx         ← Driver task card
├── tailwind.config.js
├── vite.config.js
└── package.json
```

## Rules

- The demo never breaks. Every AI feature has a non-AI fallback.
- Items are never marked "lost" from a single missed scan — always "Awaiting crew confirmation."
- No login required. Role is remembered via localStorage.
