# Convex Hull Visualizer – Graham Scan

Interactive, step-by-step simulation of the monotone-chain convex hull algorithm used in the
AAM "Geographic Boundary Identification" project (React + Vite + TypeScript + Tailwind CSS v4).

## Setup
```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests for the algorithm (vitest)
npm run build    # type-check + production build
```

## How it works
* `src/algorithm/hull.ts` – pure TypeScript, no React. `grahamScan(points)` implements Graham scan:
  remove duplicates → pivot (lowest y, ties lowest x) → sort the rest by polar angle around the pivot
  (cross-product comparator, nearer point first on equal angles) → single stack scan that pops while
  `cross(H[-2], H[-1], p[i]) <= 0` → perimeter and Shoelace area. Every operation is recorded in an immutable **trace**.
* The UI only *replays* the trace: Next/Prev/slider/Play just move an index, so every state shown is a genuine
  intermediate algorithm state. Nothing (hull, statistics, numbers) is hard-coded.
* Editing points (click, drag, delete, manual, random, presets) recomputes the trace and restarts at step 0.

## Controls
Click canvas = add point · drag = move · double-click / right-click point = delete · `←` `→` = prev/next · `Space` = play/pause.
Presets: square + interior, random, triangle, collinear, duplicates, irregular.

## Edge cases
fewer than 3 points ("at least 3 points needed") · duplicates removed before the scan ·
fewer than 3 distinct points · all points collinear (hull of 2 points, area 0) · points collinear with the pivot (only the farthest is kept).
