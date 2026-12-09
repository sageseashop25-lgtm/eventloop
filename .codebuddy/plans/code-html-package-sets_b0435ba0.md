---
name: code-html-package-sets
overview: Update code.html from individual batch model (C12, C14, T07, T09, K02, K05) to package set model (PKG-WED-A "Garden Wedding Set A" = 80 chairs + 8 tables + 1 tent, PKG-CORP-C "Corporate Dinner Set C (partial)" = 20 chairs), matching the React src/data/scenarios.json already updated.
todos:
  - id: update-js-data-and-state
    content: Update AuditCatalog, EventLoopState crew IDs, syncCrewScans array, and CameraDetectionState batch reference to package set model
    status: completed
  - id: update-crew-panel
    content: Replace 3 individual batch scan cards with 2 package set cards showing contents breakdown
    status: completed
    dependencies:
      - update-js-data-and-state
  - id: update-dashboard-and-asset-feed
    content: Update dashboard text, location map, and asset feed rows to reference package names and contents
    status: completed
  - id: update-audit-panel
    content: Replace 6 batch quick-scan chips and 3 item-type ledger groups with 2 package set entries showing contents tags
    status: completed
    dependencies:
      - update-js-data-and-state
  - id: sync-index-html
    content: Re-copy updated code.html to index.html
    status: completed
    dependencies:
      - update-js-data-and-state
      - update-crew-panel
      - update-dashboard-and-asset-feed
      - update-audit-panel
---

## User Requirements

User said: "update to package sets" — referring to `code.html` (now the active frontend, copied to `index.html`).

The React `src/data/scenarios.json` was already updated to use **package sets** in a previous session. The `code.html` prototype was NOT updated — it still uses the old **individual batch model** (C12, C14, T07, T09, K02, K05). The user wants `code.html` brought in line with the package set model.

## Product Overview

Update `code.html` from individual-item batches to package-set bundles, where each package contains multiple item types (e.g., "Garden Wedding Set A" = 80 chairs + 8 tables + 1 tent). This reflects how real rental businesses actually work — assets are packed and moved as sets, not as individual item types.

## Core Features

- Replace 6 individual batches (C12, C14, T07, T09, K02, K05) with 2 package sets (PKG-WED-A, PKG-CORP-C) across all panels
- Each package displays its contents breakdown (e.g., "80 gold chairs, 8 round tables, 1 canopy tent")
- Crew scan cards show package name + contents tags instead of single item
- Audit ledger groups by package set instead of by item type
- Dashboard text references package names instead of batch IDs
- Camera detection references PKG-WED-A instead of C12
- All JS state arrays, function calls, and ID references updated to package IDs

## Tech Stack

- Single-file HTML application (code.html → index.html)
- Tailwind CSS via CDN (with Material Design 3 theme config)
- Vanilla JavaScript (no framework, no build step)
- localStorage + BroadcastChannel for cross-tab state sync
- Python HTTP server for local serving (port 5173)

## Implementation Approach

**Strategy**: Systematically update `code.html` section-by-section, converting every reference from individual batch IDs (C12, C14, T07, T09, K02, K05) to package set IDs (PKG-WED-A, PKG-CORP-C). The package set model uses a `contents[]` array per package instead of a single `itemType`/`quantity`.

**Key decisions**:

- **Keep 2 packages** (PKG-WED-A, PKG-CORP-C) matching the React `scenarios.json` — ensures consistency between the two frontends
- **Package set PKG-WED-A** "Garden Wedding Set A" = 80 gold chairs + 8 round tables + 1 canopy tent, at Warehouse, status Usable
- **Package set PKG-CORP-C** "Corporate Dinner Set C (partial)" = 20 gold chairs, at Venue A, status Usable
- **Audit ledger** changes from 3 item-type groups (Chairs/Tables/Tents) to 2 package-set rows — each row shows the package name and its contents breakdown as tags
- **Crew panel** changes from 3 batch scan cards (C14, T09, K02) to 2 package scan cards (PKG-CORP-C at Venue A, PKG-WED-A at Warehouse)
- **Camera detection** changes batch reference from 'C12' to 'PKG-WED-A'
- **Filter counts**: "All (6)" → "All (2)", "3 / 6 Usable" → "2 / 2 Usable"

**Performance**: No performance impact — same number of DOM elements, same JS patterns. All changes are text content and ID attribute swaps.

**Backward compatibility**: The `syncEventLoopBackend()` and `sendDetectionToBackend()` functions still use the same fake `fetch()` calls (which silently fail) — only the payload content changes (batch ID string).

## Implementation Notes

- **ID case sensitivity**: JS uses lowercase IDs in `EventLoopState.crewScanned` (e.g., 'c14') but uppercase in `AuditCatalog` keys (e.g., 'C12'). Package IDs should use lowercase 'pkg-wed-a'/'pkg-corp-c' in JS state and uppercase 'PKG-WED-A'/'PKG-CORP-C' in display/catalog.
- **BroadcastChannel payload**: The `syncEventLoopBackend()` function already merges state via `{ ...existing, ...merged }` — no change needed to the sync mechanism itself.
- **Camera detection**: `CameraDetectionState` hardcodes `batch: 'C12'` in `sendDetectionToBackend()` call (line 3295) — must update to `'PKG-WED-A'`.
- **`syncCrewScans()`** iterates `['c14', 't09', 'k02']` — must update to `['pkg-corp-c', 'pkg-wed-a']`.
- **`index.html`** is a copy of `code.html` — after updating `code.html`, must re-copy to `index.html`.
- **Audit progress pill**: Line 1237 shows "3 / 6 Usable" → update to "2 / 2 Usable".
- **Audit filter buttons**: Line 1249 shows "All (6)" → update to "All (2)".

## Directory Structure

```
project-root/
├── code.html          # [MODIFY] Update all batch references to package sets across 6 panels + JS
├── index.html         # [MODIFY] Re-copy from code.html after update
└── src/data/scenarios.json  # [READ-ONLY] Reference for package set model (already updated)
```

### Detailed file changes for `code.html`:

| Section | Line(s) | Change |
| --- | --- | --- |
| Dashboard event timeline | 305 | "needs 120 Gold Chairs" → "needs Garden Wedding Set A (120 chairs)" |
| Location map — Venue A | 510 | "20 Gold Chairs (Batch C14)" → "20 Gold Chairs (PKG-CORP-C)" |
| Location map — Venue B | 534 | "80 chairs from Warehouse" → "PKG-WED-A from Warehouse" |
| Location map — Warehouse | 548 | "Batch C12 & C13 ready" → "PKG-WED-A ready for loading" |
| Asset feed — Row 1 | 735 | "C12 — Gold Chiavari Chairs (80 units)" → "PKG-WED-A — Garden Wedding Set A" |
| Asset feed — Row 2 | 750 | "T09 — Round Banquet Tables (10 units)" → "PKG-CORP-C — Corporate Dinner Set C" |
| Asset feed — Row 3 | 765 | "K02 — Canopy Tent Kit (20x20)" → merge into PKG-WED-A contents |
| Crew panel — Batch 1 | 838-868 | C14 card → PKG-CORP-C card (20 chairs, at Venue A) |
| Crew panel — Batch 2 | 870-900 | T09 card → PKG-WED-A card (80 chairs + 8 tables + 1 tent) |
| Crew panel — Batch 3 | 902-930 | K02 card → remove (merged into PKG-WED-A) |
| Audit scanner placeholder | 1176 | "e.g. C14, T09, K02" → "e.g. PKG-WED-A, PKG-CORP-C" |
| Quick-scan chips | 1187-1192 | 6 chips → 2 chips (PKG-WED-A, PKG-CORP-C) |
| Audit scan result | 1201-1208 | Show package name + contents tags |
| Audit ledger header | 1232 | "Chairs, Tables & Tent Kits" → "Package Sets" |
| Audit progress pill | 1237 | "3 / 6 Usable" → "2 / 2 Usable" |
| Audit filter "All" | 1249 | "All (6)" → "All (2)" |
| Audit ledger — Group 1 | 1258-1296 | Chairs group → PKG-WED-A row (80 chairs + 8 tables + 1 tent) |
| Audit ledger — Group 2 | 1298-1336 | Tables group → remove (merged into PKG-WED-A) |
| Audit ledger — Group 3 | 1338-1370 | Tent Kits group → PKG-CORP-C row (20 chairs) |
| JS: AuditCatalog | 2383-2390 | 6 entries → 2 entries with contents[] array |
| JS: scanCrewBatch calls | 851, 883, 915 | IDs c14/t09/k02 → pkg-corp-c/pkg-wed-a |
| JS: submitCrewManualCount calls | 863, 895, 927 | IDs c14/t09/k02 → pkg-corp-c/pkg-wed-a |
| JS: syncCrewScans array | 3016 | ['c14','t09','k02'] → ['pkg-corp-c','pkg-wed-a'] |
| JS: crew progress | 2918 | "3 / 3 scanned" → "2 / 2 scanned" |
| JS: CameraDetectionState | 3113, 3295 | batch 'C12' → 'PKG-WED-A' |