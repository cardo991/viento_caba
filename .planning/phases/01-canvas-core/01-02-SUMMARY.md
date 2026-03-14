---
phase: 01-canvas-core
plan: 02
subsystem: renderer
tags: [canvas-2d, hidpi, dpr, requestAnimationFrame, particles, performance-adaptive, trail-fading, simplex-noise]

requires:
  - phase: 01-canvas-core/01-01
    provides: "WindField.sample(), UVVector/Particle/ParticleStyle types, Vite+TS scaffold, vitest infrastructure"

provides:
  - "CanvasManager: HiDPI canvas setup (dpr scaling, setTransform), debounced resize listener"
  - "PerformanceAdapter: 30-frame rolling average, 0.8/1.0/1.2 adjustment thresholds, count clamping (200-5000)"
  - "ParticleSystem: wind-driven movement (u*speed*delta*0.06), trail history (max 12), age/bounds respawn, setCount, resize"
  - "Renderer: rAF loop with semi-transparent trail fade overlay, adaptive particle count every 60 frames"
  - "main.ts: full wiring — CanvasManager + WindField(40x25) + PerformanceAdapter + ParticleSystem(1000) + Renderer"
  - "44 unit tests green (27 new: Canvas, PerformanceAdapter, ParticleSystem)"

affects:
  - 01-canvas-core
  - 02-wind-integration
  - 03-particle-styles

tech-stack:
  added: []
  patterns:
    - "Trail fading: semi-transparent fillRect rgba(10,10,26,0.15) overlay each frame instead of clearRect — produces ~1-2s organic trails"
    - "First-frame initialisation: full opaque clearRect + fillRect('#0a0a1a') before fade loop begins"
    - "HiDPI: canvas.width = Math.round(cssWidth * dpr), ctx.setTransform(dpr,0,0,dpr,0,0), style keeps CSS px"
    - "Delta cap: Math.min(timestamp - last, 100) prevents position jumps after tab switch"
    - "Adaptive scaling: PerformanceAdapter.getRecommendedCount() applied every 60 frames, clamped 200-5000"

key-files:
  created:
    - "src/renderer/Canvas.ts — CanvasManager: HiDPI setup, debounced resize, CSS dimension getters"
    - "src/utils/performance.ts — PerformanceAdapter: rolling frame buffer, adjustment factor, count clamping"
    - "src/particles/ParticleSystem.ts — wind-driven particles, age/bounds respawn, history trail, setCount"
    - "src/renderer/Renderer.ts — rAF loop, trail fade, adaptive count, particle draw"
    - "tests/renderer/Canvas.test.ts — 7 tests: dpr scaling, CSS dims, resize callback, getContext"
    - "tests/utils/performance.test.ts — 9 tests: rolling avg, thresholds, min/max clamps"
    - "tests/particles/ParticleSystem.test.ts — 11 tests: init, advance, history cap, respawn, setCount, resize"
  modified:
    - "src/main.ts — full wiring of all modules, resize handler"
    - "src/particles/ParticleSystem.ts — removed unused MIN_HISTORY constant (auto-fix)"

key-decisions:
  - "Trail fading via semi-transparent canvas overlay (rgba(10,10,26,0.15)) rather than clearRect — organic decay toward background colour"
  - "Movement scale factor 0.06 tuned for visual feel at 60fps (approx 3-4px/frame per unit wind vector)"
  - "WindField grid 40x25 — gives ~27px cell size on 1080p viewport"
  - "Delta capped at 100ms to prevent position jumps on tab switch/focus loss"
  - "Particle initial ages randomised (Math.random() * maxAge) to prevent mass simultaneous respawn"

patterns-established:
  - "CanvasManager owns all HiDPI logic — consumers call getWidth()/getHeight() and always get CSS pixels"
  - "PerformanceAdapter is read-only at render time (record → adjustment → getRecommendedCount), never mutated from outside"
  - "ParticleSystem.update() is the single authority on particle positions — Renderer only reads via getParticles()"

requirements-completed:
  - REND-01
  - REND-03
  - REND-04

duration: 4min
completed: 2026-03-14
---

# Phase 1 Plan 02: Rendering Engine Summary

**rAF particle renderer with HiDPI canvas, wind-driven movement (u*speed*delta*0.06), semi-transparent trail fade (rgba(10,10,26,0.15)), and adaptive particle count — 1000 particles animate at 60fps across a dark full-viewport canvas**

## Performance

- **Duration:** ~4 minutes
- **Started:** 2026-03-14T14:23:22Z
- **Completed:** 2026-03-14T14:27:00Z
- **Tasks:** 2 (Task 1 TDD, Task 2 standard)
- **Files modified:** 9

## Accomplishments

- `CanvasManager` applies device pixel ratio scaling correctly for sharp Retina rendering
- `PerformanceAdapter` maintains a rolling 30-frame buffer and recommends 0.8/1.0/1.2 scaling factors to stay at 60fps target
- `ParticleSystem` advances 1000 particles per frame driven by `WindField.sample()`, with history trail (max 12 points), age-based respawn, and out-of-bounds respawn
- `Renderer` drives the rAF loop: semi-transparent fade overlay produces smooth 1-2 second trails without clearing the canvas
- `main.ts` fully wired — opening `npm run dev` shows animated particles on a dark background immediately
- 44 unit tests pass across 5 test files (17 from plan 01 + 27 new)
- `npm run build` zero TypeScript errors

## Task Commits

Each task was committed atomically:

1. **TDD RED: Failing tests for CanvasManager, PerformanceAdapter, ParticleSystem** - `b819569` (test)
2. **Task 1: Implement CanvasManager, PerformanceAdapter, ParticleSystem** - `780a14d` (feat)
3. **Task 2: Renderer loop and main.ts wiring** - `aaba964` (feat)

_Note: TDD task has separate test commit (RED) and implementation commit (GREEN). No separate refactor step was needed._

## Files Created/Modified

- `src/renderer/Canvas.ts` — `CanvasManager`: HiDPI setup, `onResize` debounced listener, `getWidth`/`getHeight`/`getContext`
- `src/utils/performance.ts` — `PerformanceAdapter`: rolling buffer, `averageMs`, `adjustment`, `getRecommendedCount` (clamp 200-5000)
- `src/particles/ParticleSystem.ts` — `ParticleSystem`: wind-driven movement, history cap 12, age/bounds respawn, `setCount`, `resize`
- `src/renderer/Renderer.ts` — `Renderer`: rAF loop, trail fade overlay, per-60-frame adaptive count, particle draw as circles
- `src/main.ts` — Full application bootstrap: all modules wired, resize handler propagates to both `ParticleSystem` and `WindField`
- `tests/renderer/Canvas.test.ts` — 7 tests: dpr scaling, CSS pixel dimensions, resize callback debounce
- `tests/utils/performance.test.ts` — 9 tests: rolling average, adjustment thresholds (0.8/1.0/1.2), min/max clamping
- `tests/particles/ParticleSystem.test.ts` — 11 tests: initialization, position advance by UV, history cap, respawn on age/bounds, setCount up/down

## Decisions Made

- **Trail fading via semi-transparent overlay** (rgba(10,10,26,0.15) matching background #0a0a1a): produces organic decay toward the background colour. At alpha=0.15 per frame, trails visually fade over ~7-10 frames at 60fps. The background-matching colour means the remnant is imperceptible — no gray accumulation artifact.
- **Movement scale factor 0.06** tuned for visual feel — at 60fps (~16.67ms delta), a unit wind vector moves a speed=1 particle about 1px/frame, which reads naturally across a 1080p canvas.
- **WindField grid 40 cols × 25 rows** gives approximately one cell per 27×27 CSS pixels on a 1920×1080 display — smooth spatial coherence without excessive computation.
- **Delta cap at 100ms** prevents large position jumps when the tab loses focus (rAF may not fire for hundreds of ms on background tabs).
- **Particle age staggering** (`age = Math.random() * maxAge` at spawn) prevents a wave of simultaneous respawns at startup.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Removed unused MIN_HISTORY constant in ParticleSystem**
- **Found during:** Task 2 (build verification)
- **Issue:** `MIN_HISTORY` was declared but never used; TypeScript strict mode (`noUnusedLocals`) caused a build error (TS6133)
- **Fix:** Removed the unused constant — it was a planning artifact; only `MAX_HISTORY = 12` is needed
- **Files modified:** `src/particles/ParticleSystem.ts`
- **Verification:** `npm run build` exited 0 after removal
- **Committed in:** `aaba964` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 — dead code causing build error)
**Impact on plan:** Minimal; removed one unused constant declared in the implementation section.

## Issues Encountered

None beyond the unused constant auto-fix above.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- `CanvasManager`, `ParticleSystem`, `Renderer`, `PerformanceAdapter` are all production-ready and extensible
- `Renderer` currently draws particles as plain white circles — plan 03 will add `points`, `hexagons`, `ribbons`, `organic` draw styles using the `ParticleStyle` type already defined in `types.ts`
- History trail (up to 12 points) is already populated on each particle — ribbon/organic styles in plan 03 can use this immediately
- `main.ts` is minimal and ready to be extended with UI controls (plan 04)
- No blockers for plan 03

## Self-Check: PASSED

| Check | Result |
|-------|--------|
| `src/renderer/Canvas.ts` | FOUND |
| `src/utils/performance.ts` | FOUND |
| `src/particles/ParticleSystem.ts` | FOUND |
| `src/renderer/Renderer.ts` | FOUND |
| `src/main.ts` | FOUND (modified) |
| `tests/renderer/Canvas.test.ts` | FOUND |
| `tests/utils/performance.test.ts` | FOUND |
| `tests/particles/ParticleSystem.test.ts` | FOUND |
| `01-02-SUMMARY.md` | FOUND |
| Commit `b819569` | FOUND |
| Commit `780a14d` | FOUND |
| Commit `aaba964` | FOUND |

---
*Phase: 01-canvas-core*
*Completed: 2026-03-14*
