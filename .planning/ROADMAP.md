# Roadmap: Vientos de Buenos Aires

## Overview

Four phases deliver the project in strict dependency order: first, a correct and performant canvas particle simulation against a synthetic wind field; then, real Open-Meteo data replaces the synthetic field and the info panel shows live conditions; then, the weather-adaptive palette and day/night mode bring the visual identity to life; finally, the complete product is deployed to GitHub Pages and validated in production. Each phase is independently verifiable before the next begins.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Canvas Core** - Particle simulation with correct UV interpolation, Retina support, and adaptive performance (completed 2026-03-14)
- [ ] **Phase 2: Data Pipeline** - Real Open-Meteo wind data feeds the simulation with auto-refresh and a live info panel
- [ ] **Phase 3: Visual Identity** - Weather-adaptive color palette, day/night mode, BA geography, and Sudestada label
- [ ] **Phase 4: Deploy** - Production deployment to GitHub Pages with CORS validation

## Phase Details

### Phase 1: Canvas Core
**Goal**: Users see animated wind particles flowing smoothly across a correctly-sized full-screen canvas, with particle behavior driven by a synthetic but spatially-coherent wind field
**Depends on**: Nothing (first phase)
**Requirements**: REND-01, REND-02, REND-03, REND-04, REND-05, REND-06
**Success Criteria** (what must be TRUE):
  1. Particles animate continuously at 60fps with visible trail fading on desktop and mid-range mobile without frame drops
  2. Canvas fills the viewport exactly on any screen size and is sharp (not blurry) on Retina/HiDPI displays
  3. Particle flow direction and speed correctly reflects the underlying UV vector field — no circular wraparound artifacts at direction crossings
  4. Particle count automatically adjusts based on device capability — low-end devices receive fewer particles, high-end devices more
  5. User can switch between multiple particle styles (points, hexagons, ribbons, organic shapes) using a UI control
**Plans:** 3/3 plans complete

Plans:
- [ ] 01-01-PLAN.md — Project scaffold, shared types, WindField with bilinear UV interpolation
- [ ] 01-02-PLAN.md — HiDPI canvas, particle system, adaptive performance, rAF renderer loop
- [ ] 01-03-PLAN.md — Four particle styles (points, hexagons, ribbons, organic) and style selector UI

### Phase 2: Data Pipeline
**Goal**: The synthetic wind field is replaced by real Open-Meteo data for CABA and Gran Buenos Aires, the simulation updates live, and a minimal info panel shows current conditions
**Depends on**: Phase 1
**Requirements**: DATA-01, DATA-02, DATA-03, DATA-04, VISL-04
**Success Criteria** (what must be TRUE):
  1. Particle flow direction and speed visibly matches reported wind conditions for Buenos Aires — a sudestada shows particles flowing from the southeast
  2. Wind data covers the full CABA + GBA area with no visible holes or dead zones in particle flow
  3. Info panel displays current wind speed (km/h), cardinal direction, and temperature pulled from the live API
  4. Data refreshes automatically every 15 minutes without resetting or flickering the particle simulation
**Plans**: TBD

### Phase 3: Visual Identity
**Goal**: The visual experience adapts to current weather conditions and time of day in Buenos Aires, with the city's geographic outline providing spatial context and cultural wind nomenclature recognized
**Depends on**: Phase 2
**Requirements**: VISL-01, VISL-02, VISL-03, CULT-01
**Success Criteria** (what must be TRUE):
  1. The background and particle color palette visibly changes to match current weather conditions — rainy conditions look different from sunny conditions
  2. The interface automatically switches between light and dark mode based on actual sunrise and sunset times in Buenos Aires — correct on both a noon visit and a midnight visit
  3. The Buenos Aires geographic outline is visible on the canvas, letting the user see which particles are over the city vs the outskirts
  4. "Sudestada" label appears on-screen when wind is blowing from the southeast at a significant velocity, and disappears when conditions change
**Plans**: TBD

### Phase 4: Deploy
**Goal**: The complete Vientos de Buenos Aires experience is live on GitHub Pages and functions correctly in production, accessible to anyone via public URL
**Depends on**: Phase 3
**Requirements**: DEPL-01
**Success Criteria** (what must be TRUE):
  1. The site loads and particles animate correctly when accessed via the public GitHub Pages URL (not localhost)
  2. Open-Meteo API requests succeed from the production domain — no CORS errors in browser console
  3. The site deploys automatically via GitHub Actions on push to the main branch
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Canvas Core | 3/3 | Complete   | 2026-03-14 |
| 2. Data Pipeline | 0/TBD | Not started | - |
| 3. Visual Identity | 0/TBD | Not started | - |
| 4. Deploy | 0/TBD | Not started | - |
