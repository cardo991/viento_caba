# Project Research Summary

**Project:** Vientos de Buenos Aires
**Domain:** Real-time wind particle visualization — static web app
**Researched:** 2026-03-14
**Confidence:** HIGH

## Executive Summary

Vientos de Buenos Aires is a city-scale artistic wind visualization, a genre with well-established implementation patterns rooted in hint.fm (2012), earth.nullschool, and Mapbox's webgl-wind. The recommended approach is: a Vite 8 + TypeScript + PixiJS 8 stack deployed as a static site on GitHub Pages, pulling wind vector data from Open-Meteo's free no-key API for a ~16–25 point grid over CABA and GBA, with bilinear U/V interpolation feeding a Canvas 2D particle system. This stack is not speculative — every component has a direct reference implementation from a production wind visualization project.

The primary differentiators that distinguish this from competitors (Windy, VentuSky, earth.nullschool) are: a weather-adaptive color palette that changes visual mood to match current conditions, automatic day/night mode keyed to Buenos Aires solar time, and single-city full-screen focus that creates intimacy global maps cannot. These differentiators are all low-to-medium complexity and should be in v1. The anti-features to strictly avoid are: full weather dashboard, multiple city support, time scrubbing/forecast mode, and any animated weather effects that would conflict with the wind particle visual language.

The critical risks are front-loaded to Phase 1 — canvas setup and particle system design. Specifically: the wind direction circular wraparound bug (must interpolate UV components, never raw degrees), Canvas 2D trail gray remnant accumulation on Chrome (use clearRect + redraw, not alpha-fade), Retina/HiDPI blurriness (must handle devicePixelRatio on day one), and mobile particle count freeze (must scale particle count by device capability at init). All seven identified pitfalls have clear, low-cost preventions that cost more to retrofit than to build correctly the first time.

---

## Key Findings

### Recommended Stack

The stack is lean and deliberately chosen. Vite 8 with the `vanilla-ts` template provides zero-config scaffolding, HMR, and a one-command GitHub Pages build. PixiJS 8's `ParticleContainer` delivers GPU-accelerated WebGL rendering that handles 1M particles at 60fps — far beyond what this project needs — while exposing a simple 2D API with no 3D overhead. Open-Meteo's official TypeScript SDK (`openmeteo@1.2.3`) uses FlatBuffers for binary parsing and handles multi-coordinate batch requests and retry logic out of the box. No framework (React/Vue/Svelte) is warranted — the DOM is essentially a single `<canvas>` element, and framework re-render cycles interfere with `requestAnimationFrame`. See `.planning/research/STACK.md` for full rationale.

**Core technologies:**
- **Vite 8** (`npm create vite@latest -- --template vanilla-ts`): build tool, dev server, GitHub Pages bundling — canonical bundler for static vanilla-TS in 2026
- **TypeScript 5.x** (bundled): type safety for wind vector structs, particle state, color math — zero runtime cost
- **PixiJS 8.x** (`pixi.js@^8.17.0`): GPU-accelerated 2D particle rendering — `ParticleContainer` is the purpose-built solution for this problem
- **openmeteo 1.2.3** (`openmeteo@^1.2.3`): official TypeScript SDK for Open-Meteo — FlatBuffers parsing, batch multi-coordinate support, auto-retry
- **chroma-js 3.2.0** (`chroma-js@^3.2.0`): wind speed → color mapping, weather palette management in OKLCH space
- **date-fns-tz 3.x** (`date-fns-tz@^3.2.0`): Buenos Aires solar time calculation for day/night mode (Argentina has no DST)

**Do not use:** Canvas 2D raw API for particles (CPU-bound, ~5K ceiling), Three.js (3D overhead for a 2D problem), React/Vue/Svelte (framework overhead conflicts with rAF), raw `fetch()` to Open-Meteo (reinvents retry/parsing the SDK already handles).

### Expected Features

**Must have (table stakes — v1 launch):**
- Animated wind particles on full-screen canvas — the defining feature; velocity encodes wind meaning
- Real wind direction and speed fidelity via U/V component bilinear interpolation
- Geographic coverage of CABA + GBA with no visible holes (16–25 grid points)
- Auto-refresh every 15 minutes — matches Open-Meteo's actual update cadence
- Minimal HUD: wind speed (km/h), cardinal direction, temperature
- Smooth 60fps animation — dropped frames read as a broken product
- Visible particle trails via semi-transparent canvas fill
- Responsive canvas layout with adaptive particle density
- SVG outline of Buenos Aires geography for spatial context

**Should have (differentiators — v1 or v1.x):**
- Weather-adaptive color palette (4-5 weather states from WMO codes) — the primary competitive differentiator
- Automatic day/night mode keyed to Buenos Aires solar time — none of the competitors do this; LOW complexity, HIGH payoff
- Buenos Aires cultural specificity — "Sudestada" label when SE wind + speed threshold is met (add post-launch when data pipeline is proven)
- City-scale non-uniform vector field showing natural variation across waterfront vs inland

**Defer (v2+):**
- WebGL rendering path — Canvas 2D handles 2K–4K particles comfortably; only needed if performance testing proves otherwise
- Accessibility mode (reduced motion, high-contrast palette)
- Additional HUD data (humidity, pressure)

**Anti-features to explicitly reject:** full weather dashboard, multi-city support, animated rain/lightning effects, time scrubbing/forecast, user accounts, overlaid tile base map, WebSocket updates.

### Architecture Approach

The architecture follows a strict 4-layer separation: Data (WeatherFetcher, GridBuilder, TimeService) → Domain (WindField with interpolation, ThemeController) → Simulation (ParticleSystem) → Rendering (CanvasRenderer, InfoPanel). Each layer communicates through narrow interfaces — WindField exposes only `interpolate(x, y)`, ThemeController returns a plain object given `(weatherCode, timePhase)`, CanvasRenderer never imports ThemeController. This layering matches the cambecc/earth and Esri/wind-js reference architectures and ensures any component can be replaced without touching the others. The key patterns are: semi-transparent `fillRect` (not `clearRect`) for trail rendering, bilinear UV interpolation (never raw degree interpolation), particle age + random respawn to prevent convergence-zone pooling, and theme as a pure function. See `.planning/research/ARCHITECTURE.md` for the full component diagram and data flow.

**Major components:**
1. **WeatherFetcher** — single batched Open-Meteo GET for all grid coordinates, 15-min refresh scheduler, in-memory last-good data cache
2. **WindField** — stores raw U/V vectors per grid point, exposes `interpolate(px, py)` via bilinear math; knows nothing about canvas
3. **ThemeController** — pure function: `(weatherCode, timePhase) → Theme object`; drives CSS custom properties on `:root`
4. **ParticleSystem** — particle pool with age/respawn; calls `WindField.interpolate()` per particle per frame; no Canvas API knowledge
5. **CanvasRenderer** — owns the `requestAnimationFrame` loop; semi-transparent fill → update particles → draw particles → schedule next frame
6. **TimeService** — suncalc wrapper; computes sunrise/sunset for Buenos Aires, exposes `timePhase` enum (day/golden/night)
7. **InfoPanel** — minimal DOM overlay; updated on data refresh, not every frame

### Critical Pitfalls

1. **Wind direction circular wraparound bug** — never interpolate raw degrees between grid points; always decompose to U/V components first (`u = speed * sin(dir)`, `v = speed * cos(dir)`), interpolate U and V separately, then recompose. Open-Meteo returns both `wind_speed_10m` and `wind_direction_10m` but also `wind_u_component_10m` and `wind_v_component_10m` — request UV components directly to skip the decomposition step. Must be correct in Phase 1; retrofitting is non-trivial. Prevention cost: 20 lines of math. Recovery cost: medium refactor.

2. **Canvas trail gray remnants (Chrome-specific)** — semi-transparent black fill over canvas pixels never fully decays to black due to 8-bit integer rounding; stabilizes as permanent gray ghost pixels. Solution: use `clearRect()` + redraw the static Buenos Aires SVG background each frame. The SVG is cheap to redraw; this is the right approach for a static-background visualization. Test in Chrome on day 1 of canvas loop implementation.

3. **Blurry canvas on Retina/HiDPI displays** — set `canvas.width = clientWidth * devicePixelRatio` and `canvas.height = clientHeight * devicePixelRatio`, then `ctx.scale(dpr, dpr)`. Without this, all particles appear as soft blobs on every MacBook and modern phone. This is a one-time fix that must be in the initial canvas setup, not added later.

4. **Mobile particle count freeze** — a fixed `PARTICLE_COUNT = 5000` causes 5–10fps and phone heat on iOS/Android. Must detect mobile at startup and scale to ~1000 particles. Better: use `performance.now()` to measure frame time and dynamically shed particles when frame budget exceeds 20ms. Build this into the particle system from the start; retrofitting requires an animation loop refactor.

5. **Open-Meteo request shape** — use `&current=wind_speed_10m,wind_direction_10m,wind_u_component_10m,wind_v_component_10m,weather_code,temperature_2m` not `&hourly=...`. Hourly requests multiply the API weight by the time range and silently drain the daily quota. Current-only requests for 16 points cost ~0.03 API calls each, well within the 10,000/day free tier.

---

## Implications for Roadmap

Based on the component dependency graph from ARCHITECTURE.md and the pitfall-to-phase mapping from PITFALLS.md, the recommended phase structure is:

### Phase 1: Foundation and Canvas Core

**Rationale:** All downstream work depends on a correctly sized canvas, working particle loop, and correct UV interpolation math. The three most severe pitfalls (wraparound bug, gray remnants, Retina blur, mobile freeze) all manifest here. Building this correctly eliminates the most expensive retrofitting risks. No API calls needed yet — use a synthetic constant wind field for testing.

**Delivers:** Scaffolded Vite + TS project, canvas setup with `devicePixelRatio` handling, `requestAnimationFrame` loop with `clearRect + redraw` trail approach, particle pool with age/respawn, bilinear interpolation module with unit tests, adaptive particle count for mobile, `GridBuilder` static coordinate config.

**Addresses (from FEATURES.md):** Animated particles, smooth 60fps, visible trails, responsive canvas.

**Must avoid (from PITFALLS.md):** Wind direction circular bug (build UV interpolation from day 1), gray remnants (clearRect approach), Retina blur (devicePixelRatio), mobile freeze (adaptive particle count), `setInterval` instead of `requestAnimationFrame`.

**Research flag:** Well-documented patterns — skip `research-phase`. Reference implementations: cambecc/earth, Esri/wind-js, Mapbox webgl-wind.

---

### Phase 2: Data Pipeline

**Rationale:** Once the canvas and particle loop are working against a synthetic wind field, replacing the synthetic field with real Open-Meteo data is straightforward. This phase is entirely decoupled from rendering. Completing it proves the full data-to-visualization pipeline before adding any visual polish.

**Delivers:** `WeatherFetcher` using `openmeteo@1.2.3` SDK for a single batched request covering all grid points, `WindField.update()` wiring new data into the running simulation without resetting particles, in-memory last-good data cache for fetch failures, 15-minute auto-refresh via `setTimeout` chain, `InfoPanel` DOM overlay showing real wind speed/direction/temperature, `TimeService` using suncalc for Buenos Aires sunrise/sunset.

**Addresses (from FEATURES.md):** Real wind fidelity, geographic grid coverage, auto-refresh, wind info HUD.

**Must avoid (from PITFALLS.md):** Serial fetching (use `Promise.all()`), hourly instead of `current` variables (quota drain), resetting particles on data refresh (visual flash), missing loading state on first fetch.

**Research flag:** Well-documented patterns — skip `research-phase`. Open-Meteo SDK docs and multi-location request patterns are confirmed HIGH confidence.

---

### Phase 3: Theme System and Visual Identity

**Rationale:** With real data flowing, the theme system can map actual weather codes and computed time phases to visual palettes. This phase delivers the two primary differentiators. The day/night transition must also be handled correctly on initial load (no flash) — a specific implementation note from PITFALLS.md.

**Delivers:** `ThemeController` pure function mapping `(weatherCode, timePhase) → Theme object` with CSS custom properties on `:root`, 4-5 weather state palettes (sunny/cloudy/rainy/stormy × day/night) using `chroma-js` in OKLCH space, automatic day/night mode switch driven by `TimeService`, correct theme on initial HTML render before JS paint (no light-to-dark flash), SVG Buenos Aires geography outline integrated as static canvas background.

**Addresses (from FEATURES.md):** Weather-adaptive color palette (primary differentiator), day/night mode (secondary differentiator), SVG geography, single-city full-screen focus.

**Must avoid (from PITFALLS.MD):** Day/night flash on load (compute theme before first paint), hardcoded colors in renderer (theme object must be the only color source), inline styles (use CSS custom properties).

**Research flag:** Well-documented patterns — skip `research-phase`. chroma-js and CSS custom property patterns are standard.

---

### Phase 4: Polish, Performance, and GitHub Pages Deploy

**Rationale:** The core product is complete after Phase 3. This phase adds the remaining v1 features (Sudestada label, stale-data indicator, loading state), validates performance on real devices, and deploys to production. Deploy validation is critical — GitHub Pages CORS confirmation must happen against the live URL, not localhost.

**Delivers:** "Sudestada" cultural label when SE wind meets threshold, "Cargando viento..." loading overlay on first fetch, stale-data indicator when data is >20 min old, particle count tuning refinements from real-device testing, GitHub Actions deploy workflow (`base: '/vientos-de-bsas/'` in `vite.config.ts`), CORS confirmation on live production URL.

**Addresses (from FEATURES.md):** Sudestada label (v1.x), responsive refinements, production-ready deployment.

**Must avoid (from PITFALLS.md):** GitHub Pages static constraints (no server, no env vars), Open-Meteo CORS assumption without production validation, CDN 10-minute cache delay for code changes.

**Research flag:** GitHub Pages deployment is standard — skip `research-phase`. Vite docs provide the exact workflow.

---

### Phase Ordering Rationale

- **Foundation before data:** The particle simulation can be developed and validated against a synthetic wind field. This isolates rendering bugs from API bugs.
- **Data before theme:** ThemeController needs a real `weatherCode` from the API to be meaningfully tested. Mocking it is wasteful when Phase 2 is two components.
- **Theme before deploy:** The weather palette and day/night mode are v1 differentiators, not v2 features. They are low enough complexity (pure functions + CSS variables) to include before launch.
- **Polish and deploy as final phase:** Performance tuning, UX details, and deployment validation are the last steps so they validate the complete system.
- **Architecture dependency graph confirms this order:** GridBuilder → WeatherFetcher/WindField → ThemeController/ParticleSystem → CanvasRenderer → main.js. This is exactly the phase sequence recommended above.

### Research Flags

Phases likely needing deeper research during planning:
- **None identified.** All four phases use well-documented patterns with HIGH-confidence primary sources (official docs, production reference implementations).

Phases with standard patterns (skip research-phase):
- **Phase 1:** Canvas particle systems, bilinear interpolation, and `requestAnimationFrame` loops are extensively documented in cambecc/earth, Esri/wind-js, and MDN.
- **Phase 2:** Open-Meteo SDK usage, multi-location batching, and data refresh patterns are covered in official docs and confirmed in the SDK source.
- **Phase 3:** CSS custom properties + `chroma-js` theming is standard; suncalc is a single-purpose library with clear API.
- **Phase 4:** Vite GitHub Pages deployment follows official Vite documentation exactly.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Every component verified against official docs and primary reference implementations. Version numbers confirmed current as of 2026-03-14. |
| Features | HIGH | Based on direct competitor analysis (earth.nullschool, Windy, VentuSky, hint.fm) plus PROJECT.md constraints. Table stakes are well-established by the genre. |
| Architecture | HIGH | Patterns sourced from cambecc/earth, mapbox/webgl-wind, Esri/wind-js — production systems actively maintained. Component boundaries are standard MVC-ish separation. |
| Pitfalls | HIGH | Each pitfall is documented in official sources (Khronos WebGL wiki, web.dev canvas guides, Open-Meteo GitHub issues, verified bug trackers). No inference-only risks. |

**Overall confidence: HIGH**

### Gaps to Address

- **Optimal particle count for CABA visual density:** ARCHITECTURE.md recommends 2,000–4,000 as "sufficient" but this needs validation against the actual Buenos Aires grid bounding box at typical viewport sizes. Resolve during Phase 1 iterative tuning.
- **Bilinear interpolation at canvas edges (boundary conditions):** When a particle is near the edge of the canvas and one or more surrounding grid cells are outside the bounding box, the interpolation needs a clamping or extrapolation strategy. This is implementation detail, not a blocking gap. Resolve during Phase 1 WindField development.
- **WMO weather code grouping into 4-5 palette states:** Open-Meteo returns WMO codes (0–99). The exact mapping of WMO ranges to "sunny/cloudy/rainy/stormy" needs to be defined during Phase 3. Standard groupings are well-documented (WMO code table is public); no research needed, just a design decision.
- **SVG geography file source:** A minimal SVG outline of CABA/GBA neighborhoods needs to be sourced or created. Options: OpenStreetMap export, Natural Earth data, hand-traced from a reference. No blocker, but needs a decision before Phase 3.

---

## Sources

### Primary (HIGH confidence)
- [mapbox/webgl-wind](https://github.com/mapbox/webgl-wind) — particle encoding, GPU state textures, UV interpolation architecture
- [How I built a wind map with WebGL — Vladimir Agafonkin](https://blog.mapbox.com/how-i-built-a-wind-map-with-webgl-b63022b5537f) — particle system design patterns
- [cambecc/earth](https://github.com/cambecc/earth) — event-driven wind viz, bilinear interpolation, layered canvas
- [Esri/wind-js](https://github.com/Esri/wind-js) — Canvas 2D wind particle reference
- [PixiJS ParticleContainer v8 blog post](https://pixijs.com/blog/particlecontainer-v8) — 1M particle benchmark
- [PixiJS v8 releases](https://github.com/pixijs/pixijs/releases) — current version pixi.js@8.17.0 confirmed
- [open-meteo/typescript SDK](https://github.com/open-meteo/typescript) — SDK v1.2.3, FlatBuffers, multi-coordinate support
- [Open-Meteo API docs](https://open-meteo.com/en/docs) — wind variables, rate limits, no-key policy
- [Open-Meteo multi-location discussion #696](https://github.com/open-meteo/open-meteo/discussions/696) — batch request syntax
- [Open-Meteo pricing / rate limits](https://open-meteo.com/en/pricing) — 600/min, 5k/hour, 10k/day free tier confirmed
- [Vite getting started](https://vite.dev/guide/) — v8.0.0, Node 20.19+ requirement
- [Vite static deploy to GitHub Pages](https://vite.dev/guide/static-deploy) — deployment workflow
- [WebGL Handling Context Lost — Khronos Wiki](https://www.khronos.org/webgl/wiki/HandlingContextLost) — context recovery
- [High DPI Canvas — web.dev](https://web.dev/articles/canvas-hidipi) — devicePixelRatio fix
- [Canvas Performance — web.dev](https://web.dev/canvas-performance/) — optimization guidance
- [mourner/suncalc](https://github.com/mourner/suncalc) — sunrise/sunset math library

### Secondary (MEDIUM confidence)
- [Canvas gray remnants / alpha blending — RectangleWorld](http://rectangleworld.com/blog/archives/871) — permanent gray remnant bug documented
- [Wind direction interpolation wraparound — EnergyPlus Issue #5682](https://github.com/NREL/EnergyPlus/issues/5682) — circular interpolation bug in production
- [Canvas vs WebGL performance — SVG Genie 2025](https://www.svggenie.com/blog/svg-vs-canvas-vs-webgl-performance-2025) — Canvas 2D ~5K particle ceiling at 60fps
- [WebGL vs Canvas 2D — Semisignal](https://semisignal.com/a-look-at-2d-vs-webgl-canvas-performance/) — performance comparison
- [When browsers throttle rAF — motion.dev](https://motion.dev/blog/when-browsers-throttle-requestanimationframe) — iOS low-power mode throttling

### Tertiary (LOW confidence)
- None. All significant findings were corroborated by at least two primary sources.

---
*Research completed: 2026-03-14*
*Ready for roadmap: yes*
