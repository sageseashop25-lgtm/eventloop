# EventLoop

**Every chair was accounted for. Every wedding is protected.**

An AI + 5G shared-asset copilot that prevents event-day shortages, lost equipment, and last-minute panic.

## What It Is

EventLoop is the shared-asset availability copilot for wedding and event rental businesses.

Know what is available, what is stuck at a venue, and which transfer can save tomorrow's wedding—without double-booking or panic-buying.

Event-rental businesses commonly manage large quantities of chairs, tables, linens, tents, décor, and staging across multiple sites, with risks including double bookings, missing returns, damage, and last-minute shortages.

## Hero Customer

A small Malaysian wedding/event rental company that supplies:

- 300 Chiavari chairs
- 80 round tables
- 200 table linens
- 20 canopy tents
- Fairy lights and floral stands
- PA systems, microphones, and projectors
- Photo-booth props
- Delivery trolleys and crates

They may serve two weddings, a corporate dinner, and a birthday party on the same weekend. Their "inventory" is not just stock in a warehouse—it is equipment scattered across venues, vans, storage yards, and subcontractor crews.

## The Real Problem

A wedding planner or rental owner does not simply ask, "How many chairs do we own?"

They ask:

- "Are 120 gold chairs actually available for Saturday?"
- "Are 30 of them still at last week's venue?"
- "Did the linens come back clean and undamaged?"
- "Can we move 20 chairs from the warehouse to Venue B before 6 PM?"
- "If we move chairs from Event A, will Event A still have enough?"
- "Should we sub-rent, delay a delivery, or change the table layout?"

## Product Concept

EventLoop turns scattered event assets into a live availability map, predicts booking conflicts, and recommends the safest transfer before a wedding setup fails.

The USP is not "we track chairs." It is:

> "We predict which event will run short, test whether a transfer will create another shortage, and send one clear action to the right crew."

### How It Works

Use QR batch labels, not a tag on every chair.

| Asset type | Tracking method | Example |
|---|---|---|
| Chairs | QR batch label on a stack or trolley | "Gold Chair Batch C12 — 40 units" |
| Tables | QR label on a trolley or pallet | "Round Table Batch T07 — 10 units" |
| Linens | QR bag or crate label | "White Linen Crate L03 — 50 pieces" |
| Tent components | QR label on component bag | "Canopy Tent Kit K02" |
| AV equipment | Individual QR label | "PA Speaker A1" |
| Décor | QR crate label | "Fairy Light Crate D05" |
| Delivery trolley | QR label | "Trolley R08" |

Staff scan the asset batch when it is:

1. Packed at the warehouse
2. Loaded onto a van
3. Delivered to a venue
4. Set up in a zone
5. Collected after the event
6. Returned to the warehouse
7. Sent for cleaning or repair

This creates a movement history without needing to tag every individual chair.

## The AI Layer

EventLoop combines:

- Booking calendar
- Asset location
- Return status
- Damage or cleaning status
- Van and driver availability
- Venue layout requirements
- Event start time
- Traffic and transfer time
- Weather risk for outdoor setups

Then it predicts:

- Which event is likely to run short
- Which assets are delayed or missing
- Which transfer can solve the shortage
- Whether the donor event will still have enough
- Whether a sub-rental is needed
- Which crew should perform the transfer

### Example Alert

> "Saturday's wedding at Venue B is short 20 gold chairs. Twenty chairs are still at Venue A from last night's corporate dinner and are scheduled for collection at 4 PM. Moving them directly to Venue B saves the booking, but Venue A's Sunday event will still have enough chairs. Recommend assigning Driver 2 to collect and transfer the chairs by 5:30 PM."

That is much more useful than "20 chairs unavailable."

## The "Safe Move" USP

Keep the strongest differentiator: do not create a new shortage while solving one.

| Option | EventLoop checks |
|---|---|
| Move chairs from Venue A to Venue B | Will Venue A's next event still have enough? |
| Use warehouse stock | Are the chairs clean, undamaged, and available? |
| Delay another delivery | Will that delay affect another confirmed booking? |
| Sub-rent from a partner | What is the cost, delivery time, and reliability? |
| Change table layout | Can the event work with fewer chairs or a different configuration? |
| Escalate | Is no safe option available before the event starts? |

## 5G Integration

### What 5G Enables

- **Live venue updates:** crew scans asset batches on-site; the warehouse sees availability immediately.
- **Priority alerts:** a missing tent component or short chair count triggers a high-priority alert.
- **Crew dispatch:** the right driver receives a mobile task with venue address, asset batch, quantity, and deadline.
- **Van connectivity:** a 5G-connected van can sync pickup and delivery status even between venues.
- **Offline resilience:** if venue connectivity is poor, the crew app buffers scans and syncs when 5G returns.

### What 5G Changes

5G is not just "faster internet." It changes who can see what, how quickly, and how reliably.

1. **One live source of truth** — Every crew scan updates the same asset record. The office, warehouse, driver, and on-site crew see the same version. This removes the "office spreadsheet versus warehouse list versus WhatsApp message" problem.

2. **Real-time movement visibility** — When a crew scans a chair batch at a venue, the warehouse dashboard updates immediately. The owner no longer needs to call and ask, "Did the chairs arrive?"

3. **Priority alerts** — A normal scan can use a standard enterprise path, while a critical event uses a priority path:

| Event | Network treatment |
|---|---|
| Routine chair scan | Standard enterprise APN |
| Daily stock summary | Standard enterprise APN |
| Wedding shortage risk | Priority slice / APN policy |
| Missing tent component | Priority slice / APN policy |
| Driver task dispatch | Priority slice / APN policy |

4. **Mobile crew coordination** — A driver or setup crew receives a task directly on their phone:

> URGENT: Move 20 Gold Chairs
> From: Venue A
> To: Venue B
> Deadline: 5:30 PM
> Reason: Prevent wedding shortage
> Evidence: Venue A has 20 chairs; Sunday event remains protected
> [Accept task] [Report issue]

This replaces a chain of WhatsApp messages with one accountable, time-stamped action.

5. **Offline resilience** — At a venue with poor connectivity, the crew app can still scan and store events locally. When 5G returns, it syncs automatically.

## What AI Changes

AI changes the workflow from recording what happened to predicting what will happen and recommending what to do.

1. **From stock count to usable availability** — AI distinguishes between owned, clean and usable, at a venue, in transit, awaiting cleaning, damaged, and committed chairs. So "200 chairs owned" becomes "120 usable for Saturday's wedding."

2. **From late discovery to early warning** — Instead of discovering a shortage when the crew arrives at the venue, EventLoop predicts it earlier.

3. **From generic alert to safe action** — A normal system says "20 chairs unavailable." EventLoop says "Move 20 chairs from Venue A to Venue B after 4 PM. Venue A's Sunday event will still have enough chairs. This avoids a RM600 sub-rental and protects the wedding setup."

4. **From manual search to guided recovery** — If a linen crate is overdue, AI can infer likely causes and recommend the next check: "Linen Crate L03 was last scanned at Venue A at 11:20 PM. Check Venue A's loading bay and contact Crew 3 before marking it missing."

5. **From reactive maintenance to preventive readiness** — AI can flag that a tent kit, PA system, or projector has a recurring issue before it is needed again.

## The Transformed Workflow

| Step | Status quo | With EventLoop |
|---|---|---|
| Check availability | Office checks an outdated spreadsheet | System shows usable stock by location, condition, booking, and cleaning status |
| Pack for an event | Crew uses a paper checklist | App generates a pick list; crew scans each asset batch |
| Load the van | Driver receives a WhatsApp list | Driver sees a live manifest and scans batches into the van |
| Deliver to venue | Venue crew calls to confirm arrival | Scan confirms delivery, location, and time automatically |
| Set up event | Crew relies on memory and photos | System confirms what was set up, what remains, and what is missing |
| Pick up after event | Fast manual count under pressure | Scan-based return checklist; damaged/missing items flagged immediately |
| Return to warehouse | Items re-enter stock without full inspection | Assets enter "cleaning," "repair," or "available" only after status is updated |
| Handle shortage | Owner calls drivers and searches the warehouse | AI identifies the shortage early and recommends the safest transfer |
| Prevent double booking | Discovered at delivery | System blocks or warns before the booking is confirmed |

## 1-2-3 Setup

1. **Label the batches** — Print QR labels for chair stacks, linen crates, tent kits, décor boxes, and trolleys. You do not need to tag every chair individually.
2. **Scan at key movement points** — Staff scan only at: van loading, event setup, pickup.
3. **EventLoop starts learning** — After a few events, it learns which assets are frequently delayed, which venues cause return delays, which item types go missing most often, which drivers or crews need support, which weekends create shortage risk, and which assets should be reserved as safety stock.

## Demo Storyline

A weekend with two overlapping events:

- **Event A: corporate dinner, Friday night** — 100 gold chairs delivered to Hotel Ballroom A. 20 chairs remain on-site after the event. Pickup is scheduled for 4 PM Saturday.
- **Event B: wedding, Saturday evening** — Requires 120 gold chairs. Warehouse has only 80 clean, available chairs. Shortage: 20 chairs.

### EventLoop Decision

1. Detect that Venue A still has 20 chairs.
2. Check that Venue A's next event does not need them.
3. Check Driver 2's route and van capacity.
4. Recommend a direct transfer from Venue A to Venue B.
5. Send a mobile task to Driver 2.
6. Show that the wedding is protected without creating a shortage at Venue A.
7. Show the alternative: sub-renting 20 chairs would cost more and arrive later.

## Three Demo Scenarios

1. **Saved Wedding** — 20-chair shortage, safe transfer from Venue A covers it.
2. **Unsafe Transfer** — 20-table shortage, transfer from Venue C is blocked (would create a new shortage). Sub-rent recommended.
3. **Missing Items** — Overdue linen crate + camera count mismatch. Status: "Awaiting crew confirmation" — never "lost."

## What to Measure

| Metric | Business meaning |
|---|---|
| Booking conflict rate | Fewer double bookings |
| Shortage lead time | Earlier warning before an event setup fails |
| Asset search time | Less time hunting for missing chairs or linens |
| Transfer success rate | More shortages solved without sub-rental |
| Donor-event safety | No transfer creates a new shortage |
| Sub-rental cost avoided | Lower emergency rental expense |
| Missing-asset rate | Fewer lost chairs, linens, or décor items |
| Crew response time | Faster coordination between warehouse, van, and venue |

## Why This Is Better Than a Generic Asset Tracker

| Generic asset tracker | EventLoop |
|---|---|
| Shows asset location | Understands event context: booking, venue, setup time, and return deadline |
| Flags "missing" | Shows last-known location, responsible crew, and uncertainty |
| Says "20 chairs unavailable" | Explains why, when it matters, and what to do |
| Suggests reordering | First checks whether existing assets can be safely transferred |
| Sends a generic alert | Sends a task to the right driver or crew |
| Tracks inventory | Protects a customer's once-in-a-lifetime event |

## Tech Stack

- React 18 + Vite
- Tailwind CSS (navy text, teal accent, green safe, red alert, amber uncertain)
- React Router v6
- TensorFlow.js COCO-SSD (CDN, live camera detection)
- Ultralytics YOLO11 (`ml/`, offline detection over the warehouse photo set)
- Supabase (Postgres + GoTrue auth + PostgREST)
- Cloudflare Pages Functions (optional LLM advisor)

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Backend Setup

The backend is Supabase (Postgres + GoTrue auth + PostgREST) plus one optional
Cloudflare Pages Function. **No secret belongs in this repository** — only
public values are committed here.

### Credentials: where each one belongs

| Value | Where it goes | Needed for |
|---|---|---|
| `VITE_SUPABASE_URL` | `.env` locally, Cloudflare Pages env vars | frontend (inlined at build time) |
| `VITE_SUPABASE_ANON_KEY` | same — publishable key, safe to expose | frontend (inlined at build time) |
| `SUPABASE_ACCESS_TOKEN` | your shell only | `scripts/apply-sql.mjs` |
| `SUPABASE_DB_URL` | your shell only | `scripts/apply-sql.mjs` (direct Postgres) |
| `LLM_API_KEY` | Cloudflare Pages env vars | optional AI advisor |
| Cloudflare API token | your shell only | `wrangler pages deploy` |

`.env` is git-ignored; `.env.example` contains placeholders only.

### 1. Apply the schema and the policies

```bash
export SUPABASE_ACCESS_TOKEN=<personal access token>   # supabase.com → Account → Access Tokens
node scripts/apply-sql.mjs supabase/001_schema.sql
node scripts/apply-sql.mjs supabase/003_auth_rls.sql
```

`003_auth_rls.sql` also carries the table GRANTs. They are required: RLS
policies only filter rows for a role that already has table privileges, and
without them PostgREST answers `401 permission denied for table <x>` even when
the policy would allow the row.

### 2. Seed the data

```bash
export SUPABASE_ANON_KEY=<publishable key>
node scripts/push-seed.mjs
```

### 3. Create the first account

Supabase dashboard → Authentication → Users → Add user. Then sign in at
`/login`; the role comes from `user_metadata.role` (`manager` | `crew` | `driver`).

### 4. Configure Cloudflare Pages

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in
Settings → Environment variables (both Production and Preview), otherwise the
deployed build boots in demo mode. `LLM_API_KEY` is optional.

## Vision Detection (YOLO)

There are two real detectors. Neither one is a simulation.

| Where | Model | What it does |
|---|---|---|
| Browser (`src/pages/CameraCheck.jsx`) | TensorFlow.js COCO-SSD (`lite_mobilenet_v2`, CDN) | live camera frames + uploaded photo, draws boxes, compares against the selected batch |
| Offline (`ml/detect.py`, `ml/server.py`) | Ultralytics **YOLO11m** (`ml/yolo11m.pt`, COCO pretrained) | batch inference over `20photo/pictures/`, writes `src/data/detections.json` and serves `/detect` over FastAPI |

### Measured on the 38 warehouse photos

| Config | Result |
|---|---|
| `yolo11s` @ conf 0.45 (the original setting) | **0 chairs, 0 tables** — every real detection was discarded |
| `yolo11s` @ conf 0.10 | 8 chairs in `keping_01.png` |
| `yolo11m` @ conf 0.10 | 20 chairs in `keping_01.png` |
| `yolo11m` @ conf 0.10 + TTA | **202 chairs, 6 tables across 19 of 38 photos** |

`conf=0.45` was the bug: the photos are the hard case for a COCO model, and the
threshold sat above every true detection.

### Regenerate the audit

```bash
ml\.venv\Scripts\python ml\detect.py          # or: npm run detect
ml\.venv\Scripts\python ml\detect.py --conf 0.15 --no-tta
```

Weights resolve in order: `$YOLO_WEIGHTS` → `ml/yolo11m.pt` → `ml/yolo11s.pt`.
The output is written to `ml/detections.json` and `src/data/detections.json`
(the Camera Check screen renders it as the "Offline vision audit" panel).

### Live detection service

```bash
ml\.venv\Scripts\python -m uvicorn ml.server:app --port 8765   # npm run yolo:serve
```

`GET /health` returns the model and the active threshold, `POST /detect`
(accepts base64 images) returns the boxes plus `diagnostics.ignoredClasses` so a
low count can be explained instead of showing a bare zero.

### Honest limits

- Only COCO classes **56 (chair)** and **60 (dining table)** are counted.
- Stacked chairs are sampled, not counted — vision says "stock is here", the
  manifest says how many.
- Edge-on round tables are never recognised as "dining table" by a COCO model
  (they read as "surfboard"/"train"), so **table totals stay manifest-verified**.
- Low-confidence hits are reported, never auto-confirmed.

## Deploy to Cloudflare Pages

```bash
npm run build
```

Output is in the `dist/` folder: `dist/index.html` (Vite entry), `dist/assets/`,
`dist/code.html` (the legacy prototype, served at `/code.html`), `dist/data/*.json`
and `dist/_redirects`.

Deploy via the Cloudflare Pages dashboard:

1. Go to pages.cloudflare.com → Create a project → Connect to Git
2. Select the `eventloop` repo
3. Build command: `npm run build`
4. Build output directory: `dist`
5. Click Save and Deploy

Or from the CLI:

```bash
npx wrangler login
npx wrangler pages project create eventloop-app
npm run deploy          # wrangler pages deploy dist --project-name=eventloop-app
```

> Use **your own** project name. `eventloop` is already taken on Cloudflare by an
> unrelated site — `eventloop.pages.dev` serves a different product entirely, so
> pushes to this repo will never change it.

The `public/_redirects` file ensures all routes serve `index.html` (SPA routing).
Static files (`/code.html`, `/data/*.json`, `/assets/*`) are served before the
redirect rule applies.

### Required Pages environment variables

`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` must be set in
Settings → Environment variables (Production **and** Preview) — Vite inlines them
at build time, and without them the deployed build silently boots in demo mode.

### Optional: Enable the AI Advisor

The Operations Advisor works without any API key (rule-based). To enable LLM-powered advice:

1. Get a free API key from Groq (console.groq.com) or any OpenAI-compatible provider.
2. In Cloudflare Pages dashboard → Settings → Environment Variables:
   - `LLM_API_KEY` = your API key
3. Redeploy.

If the key is missing or the call fails, the app silently uses the rule-based advisor. **The demo never breaks.**

## Rules

- The demo never breaks. Every AI feature has a non-AI fallback.
- Items are never marked "lost" from a single missed scan — always "Awaiting crew confirmation."
- No login required. Role is remembered via localStorage.

## Pitch Line

> "5G gives every crew, van, and venue the same live view of every asset. AI turns that view into an early warning and a safe action—before a wedding setup fails."

Or more concisely:

> "5G makes the assets visible. AI makes the next decision obvious."
