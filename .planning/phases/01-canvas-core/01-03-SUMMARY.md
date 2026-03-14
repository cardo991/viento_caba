---
phase: 01-canvas-core
plan: 03
subsystem: particle-styles
tags: [canvas-2d, particle-styles, hexagons, ribbons, organic, ui-overlay, style-selector, tdd]

requires:
  - phase: 01-canvas-core/01-02
    provides: "Renderer rAF loop, ParticleSystem with history trail, CanvasManager, PerformanceAdapter, main.ts bootstrap"

provides:
  - "particleStyles.ts: drawPoint, drawHexagon, drawRibbon, drawOrganic, drawParticle dispatcher"
  - "StyleSelector: fixed DOM overlay, 4 buttons, active class indicator, onChange callback, setStyle() API"
  - "Renderer.setStyle(style): live style switching, takes effect on next rAF frame"
  - "67 unit tests green (44 carried forward + 17 particleStyles + 6 StyleSelector)"
  - "npm run build: zero TypeScript errors, 10.42 kB JS bundle"

affects:
  - 01-canvas-core
  - 02-wind-integration

tech-stack:
  added: []
  patterns:
    - "Particle style dispatch: drawParticle(ctx, particle, style) called per-particle each frame — O(n) switch, no allocation"
    - "Age-based alpha: globalAlpha = 1 - (age/maxAge) * 0.7 applied per draw call, reset to 1 after"
    - "Hexagon rotation: ctx.save/translate/rotate/restore pattern for oriented polygon"
    - "Ribbon: quadratic bezier through midpoints of consecutive history pairs (smooth path standard technique)"
    - "Organic teardrop: arc for head + two bezierCurveTo curves tapering to tail point, elongation scales with speed"
    - "StyleSelector: inline styles only (no external CSS), pointer-events: none on canvas lets overlay receive clicks"

key-files:
  created:
    - "src/particles/particleStyles.ts — drawPoint, drawHexagon, drawRibbon, drawOrganic, drawParticle with age-based alpha"
    - "src/ui/StyleSelector.ts — StyleSelector class: 4-button fixed overlay, active class management, onChange + setStyle() API"
    - "tests/particles/particleStyles.test.ts — 17 tests: dispatch, edge cases, primitive verification per style"
    - "tests/ui/StyleSelector.test.ts — 6 tests: 4 buttons created, onClick fires correct style, active class toggles, setStyle() does not fire onChange"
  modified:
    - "src/renderer/Renderer.ts — added currentStyle field, setStyle() method, replaced inline arc with drawParticle()"
    - "src/main.ts — imports StyleSelector, creates instance after Renderer, wires onChange to renderer.setStyle()"
    - "src/style.css — canvas pointer-events: none"

key-decisions:
  - "globalAlpha per draw call (not ctx.fillStyle alpha) — ensures alpha reset after each particle, avoids alpha bleed between styles"
  - "Ribbon falls back to drawPoint when history < 2 — avoids empty-path stroke artifacts on freshly-spawned particles"
  - "Organic elongation capped at +6px beyond base 4px — prevents visual clutter at high wind speeds"
  - "StyleSelector uses inline styles programmatically — zero external CSS dependency, works without class injection into <head>"

requirements-completed:
  - REND-05
  - REND-06

duration: 4min
completed: 2026-03-14
---

# Phase 1 Plan 03: Particle Styles and UI Selector Summary

**Four particle drawing styles (points, hexagons, ribbons, organic) with a fixed bottom-right style selector overlay wired live to the Renderer — 67 tests green, zero TypeScript errors**

## Performance

- **Duration:** ~4 minutes
- **Started:** 2026-03-14T14:29:46Z
- **Completed:** 2026-03-14T14:33:21Z
- **Tasks:** 2 of 3 auto (Task 3 is human-verify checkpoint — pending user sign-off)
- **Files modified:** 7

## Accomplishments

- `particleStyles.ts` provides four distinct drawing functions and a dispatcher used by `Renderer`
  - `drawPoint`: filled circle, 1.5px radius, alpha fades 1.0 → 0.3 over particle lifetime
  - `drawHexagon`: 6-vertex polygon, rotated to face velocity direction, radius 2.5px
  - `drawRibbon`: smooth quadratic bezier through particle history midpoints, 1.5px line, falls back to point when history < 2
  - `drawOrganic`: teardrop shape (arc + 2 bezierCurveTo curves), oriented toward velocity, elongation 4-10px scales with speed
- `StyleSelector` creates a fixed bottom-right DOM overlay (rgba(10,10,26,0.72) background, blur) with 4 buttons; active button has visible highlight class
- `Renderer.setStyle()` added — takes effect on the next rAF frame, no restart required
- `main.ts` bootstraps the selector and wires onChange to `renderer.setStyle()`
- `style.css` sets `pointer-events: none` on canvas so the overlay intercepts clicks
- 67 unit tests pass across 7 test files
- `npm run build` exits 0, JS bundle 10.42 kB (gzip 4.10 kB)

## Task Commits

1. **TDD RED: Failing tests for particle drawing styles** - `ff11237` (test)
2. **Task 1: Implement four particle drawing styles** - `6ff0eb4` (feat)
3. **TDD RED: Failing tests for StyleSelector** - `817aa74` (test)
4. **Task 2: Style selector UI and Renderer integration** - `16e61a0` (feat)

_Task 3 (human-verify checkpoint) is pending user visual sign-off._

## Files Created/Modified

- `src/particles/particleStyles.ts` — four draw functions + `drawParticle` dispatcher; age-based alpha; edge-case guards
- `src/ui/StyleSelector.ts` — `StyleSelector`: fixed overlay, 4 style buttons, `active` class management, `onChange`, `setStyle()`
- `src/renderer/Renderer.ts` — `currentStyle` field, `setStyle()` method, render loop uses `drawParticle()` instead of inline arc
- `src/main.ts` — imports and wires `StyleSelector` to `renderer.setStyle()`
- `src/style.css` — `canvas { pointer-events: none }` to allow overlay clicks
- `tests/particles/particleStyles.test.ts` — 17 tests covering dispatch, edge cases, and per-primitive verification
- `tests/ui/StyleSelector.test.ts` — 6 tests covering button creation, click events, active class toggle, and programmatic setStyle

## Decisions Made

- **globalAlpha reset after each draw call:** Each style function sets `ctx.globalAlpha = ageAlpha(particle)` at start and resets to `1` at end. This prevents alpha leaking to other draw calls (e.g., the trail overlay) and is safer than batching fill/stroke calls.
- **Ribbon history < 2 fallback to drawPoint:** A particle spawns with an empty history; the first 1-2 frames have insufficient points for a bezier path. Falling back to a point avoids a degenerate single-segment stroke artifact.
- **Organic elongation formula: 4 + min(speed * 2, 6):** The base 4px tail ensures even slow particles have a visible teardrop shape. The `min(..., 6)` cap prevents excessively long shapes at wind speeds above ~3.
- **Inline styles on StyleSelector:** Writing styles directly in TypeScript (no injected `<style>` tag) keeps the component self-contained, avoids CSS specificity collisions, and works without a DOM head access.

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required for Task 3 (Human Verify)

Run `npm run dev` in the project root, then visit http://localhost:5173 and follow the visual checklist in Task 3 of the plan.

## Next Phase Readiness

- All four particle styles and the live selector are production-ready
- Phase 1 automated tasks are fully complete; pending final human visual sign-off (Task 3)
- Phase 2 (Wind Integration) can begin as soon as Task 3 is approved

## Self-Check: PASSED

| Check | Result |
|-------|--------|
| `src/particles/particleStyles.ts` | FOUND |
| `src/ui/StyleSelector.ts` | FOUND |
| `src/renderer/Renderer.ts` | FOUND (modified) |
| `src/main.ts` | FOUND (modified) |
| `src/style.css` | FOUND (modified) |
| `tests/particles/particleStyles.test.ts` | FOUND |
| `tests/ui/StyleSelector.test.ts` | FOUND |
| Commit `ff11237` | FOUND |
| Commit `6ff0eb4` | FOUND |
| Commit `817aa74` | FOUND |
| Commit `16e61a0` | FOUND |

---
*Phase: 01-canvas-core*
*Completed (auto tasks): 2026-03-14*
