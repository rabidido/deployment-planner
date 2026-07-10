# Deployment Planner

A mobile-first, offline PWA for planning tabletop deployments on a 60×44"
virtual battlefield. Load a terrain layout, drop unit bases into your
deployment zone, and check distances and line of sight — all on-device, no
backend, no accounts.

> **Unofficial fan-made tool. Not affiliated with or endorsed by Games
> Workshop.** Unit data, where used, comes from the community-maintained
> [BSData](https://github.com/BSData) project. This repo contains no
> copyrighted artwork, icons, rules text, or datasheet stats — only original
> geometry encoded as JSON and rendered by our own canvas.

## Status

| Phase | Scope | State |
|---|---|---|
| 0 | Scaffold: Vite + React + TS + PWA + Konva, CI, offline shell | ✅ Done |
| 1 | Board render, pan/pinch/zoom-to-fit, layout picker, layout editor | ✅ Done |
| 2 | Units & placement (staging tray, deploy, drag + loupe, validation, undo) | ✅ Done |
| 3 | Import (paste + BSData catalog browser) | ⏳ Next |
| 4 | LOS & distance tools | ⏳ Planned (geometry core already tested) |
| 5 | Persist, share links, polish | ⏳ Planned |

## Develop

```bash
npm install
npm run dev        # local dev server
npm run test       # vitest (geometry + parsers)
npm run build      # typecheck + production build
npm run preview    # serve the production build
```

## Architecture

- **Coordinates** are in inches everywhere (origin top-left, y down). A single
  scale factor (`pxPerInch`) converts to screen pixels — pixel math is never
  hardcoded. See `src/geometry/scale.ts`.
- **Geometry** (`src/geometry/`) — distance, point-in-polygon, segment
  intersection, and the 2D line-of-sight approximation. This is the tested core
  (`*.test.ts`).
- **Domain** (`src/domain/`) — serializable types and 11th-edition constants.
  Values that still need verification are flagged `NEEDS DATA` in
  `constants.ts`.
- **Data** (`src/data/`) — bundled placeholder layouts, `missions.json`,
  `baseSizes.json` (seeded with Adeptus Mechanicus), and the base-size
  resolver.
- **State** (`src/state/`) — Zustand stores. `boardStore` holds the current
  plan, view transform, tool, and layout-editor state; `libraryStore` persists
  custom layouts and saved plans to IndexedDB.
- **Components** (`src/components/`) — Konva `Board`, bottom `Toolbar`, sheets.

## Hosting

Configured for **GitHub Pages** under the base path `/deployment-planner/`
(single config value at the top of `vite.config.ts`). Pushing to `main`
publishes via `.github/workflows/deploy.yml`. Enable Pages → "GitHub Actions"
in repo settings.

## Open questions / data still needed

These are deliberately not guessed (see the implementation plan):

1. **Event Companion layout measurements** — the three bundled layouts are
   placeholders. Encode real geometry via the in-app layout editor
   (More → Edit layout), or supply measurements to add to `src/data/layouts/`.
2. **Objective control range** and **unit coherency rule** — current 11th-ed
   values flagged `NEEDS DATA` in `src/domain/constants.ts`.
3. **List paste formats** — a sample export from the official app and New
   Recruit is needed before writing the paste parser (Phase 3).
