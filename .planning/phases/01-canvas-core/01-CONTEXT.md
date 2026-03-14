# Phase 1: Canvas Core - Context

**Gathered:** 2026-03-14
**Status:** Ready for planning
**Source:** User input (direct)

<domain>
## Phase Boundary

Phase 1 delivers the particle simulation engine against a synthetic wind field. No real API data yet — that's Phase 2. No weather-adaptive colors or day/night — that's Phase 3. This phase proves the rendering pipeline works: smooth animation, correct vector field interpolation, responsive canvas, adaptive performance, and switchable particle styles.

The project is inspired by "Winds of Boston" — an artistic, immersive wind visualization. The aesthetic is minimalist and experiential, not dashboard-like.

</domain>

<decisions>
## Implementation Decisions

### Rendering Approach
- Canvas 2D for particle rendering (WebGL deferred to v2 per PERF-01)
- Trail fading via semi-transparent canvas clear (globalAlpha approach) for smooth trails
- requestAnimationFrame loop targeting 60fps

### Wind Field (Synthetic)
- Synthetic UV vector field using procedural noise (Perlin/simplex) to simulate spatially-coherent wind patterns
- Bilinear interpolation between grid points for smooth particle trajectories (REND-02)
- Field should feel natural — no obvious grid artifacts or circular wraparound at direction boundaries

### Canvas Setup
- Full viewport canvas (100vw x 100vh) with proper devicePixelRatio scaling for HiDPI/Retina (REND-03)
- Resize handling on window resize events

### Performance Adaptation
- Measure frame times to detect device capability
- Dynamically adjust particle count: fewer on low-end, more on high-end (REND-04)
- Target: smooth 60fps on mid-range mobile

### Particle Styles
- Multiple styles: points (default), hexagons, ribbons, organic shapes (REND-05)
- UI selector for switching between styles (REND-06)
- Each style should convey wind movement in its own way

### Claude's Discretion
- Specific noise algorithm choice (Perlin vs simplex vs other)
- Particle lifecycle details (spawn, age, fade, respawn)
- Exact particle count ranges for performance tiers
- UI placement and design of the style selector
- Project scaffolding (bundler, folder structure, dependencies)

</decisions>

<specifics>
## Specific Ideas

- Inspired by "Winds of Boston" (hint.fm/wind style visualization)
- The overall project fetches real Buenos Aires wind data via Open-Meteo (Phase 2), but Phase 1 uses synthetic data to prove the renderer
- Particle trails should create a flowing, organic feel — the wind should feel alive
- The visualization is meant to be beautiful and meditative, not utilitarian

</specifics>

<deferred>
## Deferred Ideas

- Real API wind data integration (Phase 2)
- Weather-adaptive color palettes (Phase 3)
- Day/night automatic mode switching (Phase 3)
- Buenos Aires geographic outline (Phase 3)
- Info panel with wind speed/direction/temperature (Phase 2)
- Sudestada label (Phase 3)
- WebGL rendering path (v2)

</deferred>

---

*Phase: 01-canvas-core*
*Context gathered: 2026-03-14 via direct user input*
