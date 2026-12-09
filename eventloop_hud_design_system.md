---
name: "EventLoop Industrial HUD"
description: "Light-mode cyberpunk HUD design system styled as an industrial-grey console with a single hot-magenta accent on a pale bone substrate."
---

## Overview

EventLoop Industrial HUD is a light-mode tactical logistics console built for wedding and event rental operations teams. It pairs a pale bone substrate with machined industrial-grey panel chassis and a single hot-magenta signal accent, giving dispatchers immediate clarity on available inventory, assets stranded at venues, and time-critical transfer routes.

Every panel is engineered as an isolated, self-contained hardware module with crisp hairline borders, explicit spacing gaps, and corner-bracket reticles so individual UI components can be read, operated, and referenced independently.

## Colors

The palette anchors on a pale bone substrate (`surface` / `background`) and stepped industrial-grey console surfaces (`surface-container-low` through `surface-container-highest`), accented by a single high-energy hot-magenta (`primary-container` / `primary`) reserved strictly for active deployment slots, summon-marker locks, and urgent transfer actions. Semantic status tones (`success`, `warning`, `error`) are used exclusively for asset availability, venue-hold alerts, and conflict states.

```yaml
colors:
  primary: "#AC0054"
  on-primary: "#FFFFFF"
  primary-container: "#D9006C"
  on-primary-container: "#FFF0F1"
  secondary: "#A6335D"
  on-secondary: "#FFFFFF"
  secondary-container: "#FD77A1"
  on-secondary-container: "#740638"
  tertiary: "#006521"
  on-tertiary: "#FFFFFF"
  tertiary-container: "#00812D"
  on-tertiary-container: "#D4FFCF"
  error: "#B91D20"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#93000E"
  warning: "#9B4500"
  on-warning: "#FFFFFF"
  warning-container: "#FFDBCA"
  on-warning-container: "#331200"
  success: "#006D42"
  on-success: "#FFFFFF"
  success-container: "#93F7BB"
  on-success-container: "#002110"
  background: "#F9FAF6"
  on-background: "#1A1C1A"
  surface: "#F9FAF6"
  surface-dim: "#D9DAD7"
  surface-bright: "#F9FAF6"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F3F4F0"
  surface-container: "#EDEEEA"
  surface-container-high: "#E7E8E5"
  surface-container-highest: "#E2E3DF"
  on-surface: "#1A1C1A"
  surface-variant: "#FFD9E1"
  on-surface-variant: "#5A3F46"
  outline: "#757875"
  outline-variant: "#C6C7C3"
  inverse-surface: "#2E312F"
  inverse-on-surface: "#F0F1ED"
  inverse-primary: "#FFB1C5"
  neutral-10: "#1A1C1A"
  neutral-20: "#2E312F"
  neutral-30: "#454745"
  neutral-40: "#5D5F5C"
  neutral-50: "#757875"
  neutral-60: "#8F918E"
  neutral-70: "#AAACA8"
  neutral-80: "#C6C7C3"
  neutral-90: "#E2E3DF"
  neutral-95: "#F0F1ED"
  primary-90: "#FFD9E1"
  primary-95: "#FFECEF"
```

## Typography

**Space Grotesk** drives technical display headers and panel titles, **Ubuntu** handles operational body copy and venue notes, and **Space Mono** renders telemetry readouts, slot indices, timestamps, and asset SKUs with `tabular-nums` alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Space Grotesk"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Space Grotesk"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.4px
  body-md:
    fontFamily: "Ubuntu"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Ubuntu"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Space Mono"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0.5px
  label-md:
    fontFamily: "Space Mono"
    fontSize: 11px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.6px
  label-sm:
    fontFamily: "Space Mono"
    fontSize: 10px
    fontWeight: 400
    lineHeight: 14px
    letterSpacing: 0.8px
```

## Layout & Spacing

The desktop HUD uses a **12-column Fluid Console Grid** (`max-width: 1440px`) with explicit `16px` gutters between modular panels so every component sits as a distinct, isolatable hardware block on the pale bone canvas. A strict `4px` base unit (`4px`, `8px`, `12px`, `16px`, `24px`) governs all internal padding and grid tracks. On viewports below `1024px`, multi-column HUD zones stack into a single vertical column with preserved panel isolation.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

Hierarchy relies on **stepped industrial-grey tonal layers** (`surface-container-low`, `surface-container`, `surface-container-high`) paired with **crisp 1px structural borders** (`outline-variant` for resting panels, `neutral-50` for active console frames, and `primary-container` for summoned/locked targets). Drop shadows are omitted in favor of flat, machined chassis depth and subtle 1px inner bevel highlights.

## Shapes

Panels and controls use **precision-machined minimal radii**: `2px` (`sm`) for telemetry badges, deployable slot cells, and input fields; `4px` (`DEFAULT`) for modular HUD panels and action buttons; `6px` (`md`) for outer console frames; and `9999px` (`full`) reserved solely for live status indicator dots and radar marker reticles.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 4px
  md: 6px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel **crisp, mechanical, and immediate**. Slot selections, marker locks, and filter toggles snap in `100ms` (`ease-out`), while the summon-the-marker reticle and transfer route drawer settle in `220ms` (`cubic-bezier(0.2, 0, 0, 1)`). Only `transform`, `opacity`, and color properties animate; `prefers-reduced-motion` is respected.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  marker-lock:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  panel-reveal:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is **concise, operational, and telemetry-driven** — built for dispatchers under wedding-eve time pressure.

- **Tone:** Direct, factual, zero fluff. Avoid marketing adjectives.
- **Capitalisation:** `UPPERCASE` monospace for telemetry codes, panel IDs, and status tags (`SLOT-04`, `STUCK @ VENUE`, `READY`); sentence case for venue names, asset descriptions, and action labels.
- **Terminology:** Use *Deployable Slot*, *Stuck at Venue*, *Transfer Route*, *Summon Marker*, and *Clearance*.
- **Actions:** Verb-first labels (`Summon Marker`, `Lock Transfer`, `Release Slot`, `Inspect Manifest`).
- **Numbers:** Always `tabular-nums` (`14/20`, `02:15:00`, `94.2%`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
