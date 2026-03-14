# Stack Research

**Domain:** Real-time wind particle visualization — static web app
**Researched:** 2026-03-14
**Confidence:** HIGH (core choices) / MEDIUM (interpolation)

---

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Vite | 8.x (latest via `npm create vite@latest`) | Build tool, dev server, GitHub Pages bundling | The canonical bundler for static vanilla-TS projects in 2025. `npm create vite@latest -- --template vanilla-ts` gives zero-config HMR, esbuild-speed TS transpilation, and a one-command `vite build` that produces a `/dist` folder ready for Pages. No alternative comes close for this scope. |
| TypeScript | 5.x (bundled with Vite template) | Type safety, IDE support | Wind data has U/V components, particle state structs, and color-map math — all benefit from types. Strict mode catches null bugs that are common in canvas animation. Zero runtime cost, entirely erased by esbuild. |
| PixiJS | 8.x (`pixi.js@^8.17.0`) | WebGL 2D rendering, particle system | ParticleContainer in v8 renders **1 million particles at 60 fps** on consumer hardware (MacBook M3 benchmark, official blog). Specifically designed for 2D — no 3D overhead from Three.js. The `ParticleContainer` class renders via GPU batching with only `position` as dynamic by default, which is exactly what wind particles need. Far simpler API than raw WebGL shaders while matching their performance at this particle count (thousands, not millions). |
| openmeteo | 1.2.3 (`openmeteo@^1.2.3`) | Open-Meteo API client | Official TypeScript SDK from the Open-Meteo team. Uses FlatBuffers (binary, zero-copy) for parsing — faster than JSON for time-series arrays. `fetchWeatherApi()` accepts arrays of lat/lng to fetch all grid points in a single call returning `WeatherApiResponse[]`. Includes auto-retry with exponential backoff. This is the right client for this API. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| chroma-js | 3.2.0 (`chroma-js@^3.2.0`) | Color scale: wind speed → color, weather theme palettes | Use for all color mapping. `chroma.scale(['#color1','#color2']).domain([0, 80])` maps wind km/h to a gradient. Handles dark/light mode variants by operating in OKLCH space. Tiny (17 KB gzipped), zero dependencies. Do not hand-roll HSL math when this exists. |
| date-fns-tz | 3.x (`date-fns-tz@^3.2.0`) | Buenos Aires timezone handling (America/Argentina/Buenos_Aires) | Argentina does not observe DST, but the day/night boundary for light/dark mode must be calculated against local time, not UTC. Use `toZonedTime()` and compare against calculated solar events. Only needed for the day/night mode logic — do not import date-fns core, this package re-exports what's needed. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| `npm create vite@latest -- --template vanilla-ts` | Project scaffold | Generates `tsconfig.json` with `strict: true`, `isolatedModules: true`, `moduleResolution: bundler`. Keep the generated config — it is correctly set up for Vite 8. |
| GitHub Actions (`actions/deploy-pages`) | CI/CD deploy to GitHub Pages | Vite docs provide the exact workflow. Set `base: '/vientos-de-bsas/'` in `vite.config.ts`. The workflow: checkout → setup Node → `npm ci` → `vite build` → upload `/dist` → deploy. No server needed. |
| ESLint 9 + `@typescript-eslint` | Lint | Optional but recommended for canvas animation code where `any` creep is common. Flat config (`eslint.config.ts`). |

---

## Installation

```bash
# Scaffold (run once, replaces manual npm init)
npm create vite@latest vientos-de-bsas -- --template vanilla-ts
cd vientos-de-bsas

# Core runtime dependencies
npm install pixi.js@^8.17.0
npm install openmeteo@^1.2.3
npm install chroma-js@^3.2.0
npm install date-fns-tz@^3.2.0

# Type definitions (chroma-js ships its own types in v3, but verify)
npm install -D @types/chroma-js

# Dev dependencies (ESLint, optional)
npm install -D eslint@^9 typescript-eslint
```

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Raw Canvas 2D API for particles | Canvas 2D is CPU-bound. Practical limit is ~5,000 particles at 60 fps (acknowledged in earth.nullschool.net's own source). For thousands of simultaneous wind particles with trail fade, you'll hit frame budget instantly on mid-range devices. | PixiJS v8 `ParticleContainer` (GPU-accelerated WebGL) |
| Three.js | Massive 3D library (~600 KB) for a 2D problem. Adds complexity without benefit. The 3D scene graph, camera, lighting systems are dead weight. | PixiJS v8 (purpose-built 2D) |
| deck.gl | Excellent for geospatial data layers on top of maps, but this project has no base map — it's a pure particle canvas over a Buenos Aires outline. deck.gl's map dependency (MapLibre/Mapbox) is unnecessary coupling. | PixiJS v8 standalone |
| mapbox-webgl-wind (the reference repo) | Vladimir Agafonkin's demo uses raw GLSL shader code to encode particle state in textures and update positions on the GPU. Excellent for 1M+ particles but requires writing GLSL, managing framebuffers, and encoding/decoding float textures by hand. This project needs thousands of particles, not millions — the engineering cost is not justified. | PixiJS v8 (same 60 fps result, no GLSL required) |
| OpenWeatherMap or WeatherAPI | Require API keys, have rate limits, and cost money at scale. | Open-Meteo (free, no key, no rate limit for non-commercial use) |
| Direct `fetch()` to Open-Meteo | Reinvents retry logic, response parsing (FlatBuffers vs JSON), and multi-location batching that the official SDK already provides. | `openmeteo` npm package |
| React / Vue / Svelte | Animation-heavy canvas apps do not benefit from a component framework. The DOM is essentially a single `<canvas>` element. Framework re-render cycles interfere with `requestAnimationFrame`. | Vanilla TypeScript |
| Webpack / Parcel / Rollup (manual setup) | No reason to configure from scratch. Vite 8 provides faster builds, better HMR, and native GitHub Pages deployment support out of the box. | Vite 8 |

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| PixiJS v8 ParticleContainer | mapbox/webgl-wind (raw GLSL) | Only if you need 500K+ particles and accept writing/maintaining GLSL shader code directly |
| PixiJS v8 ParticleContainer | Canvas 2D + `requestAnimationFrame` | Only for a prototype or if particle count is under ~2,000 and performance is not critical |
| `openmeteo` SDK | `fetch()` with JSON API directly | If you need to minimize bundle size and can accept implementing retry/error handling manually |
| `chroma-js` | Hand-rolled HSL interpolation | If bundle size is extremely critical (<1 KB budget) — but chroma-js is 17 KB and provides vastly better color science (OKLCH perceptually uniform) |
| `date-fns-tz` | `Intl.DateTimeFormat` + `toLocaleString()` | Viable if you only need to format display strings — but for programmatic day/night boundary math, the Intl API is awkward |
| Vite | Parcel 2 | Parcel has zero-config appeal, but Vite 8 is faster, better documented for GitHub Pages, and has larger ecosystem support in 2025 |

---

## Stack Patterns by Variant

**If you want the particle trail effect (particles fade behind them):**
- Draw a semi-transparent rectangle over the entire canvas each frame before updating particles: `ctx.fillStyle = 'rgba(bg, 0.05)'`
- With PixiJS: apply a `ColorMatrixFilter` with low alpha, or maintain a secondary `RenderTexture` that gets alpha-composited
- Do NOT clear the canvas fully on each frame — that removes the trail

**If the Open-Meteo grid points return inconsistent data (e.g., some points fall on water/estuary):**
- Use `&cell_selection=nearest` parameter to force grid-cell selection without elevation adjustment
- Build the Buenos Aires grid as ~12-16 points covering the CABA + GBA bounding box (~34.3°S to ~34.9°S, ~58.3°W to ~58.8°W)

**If PixiJS v8 canvas fallback is needed (old browsers, CI screenshots):**
- PixiJS v8 dropped Canvas 2D renderer — there is no built-in fallback
- For CI/test environments use `jsdom` + mock canvas; do not ship a canvas fallback for production
- See issue #10614 in pixijs/pixijs for current status

---

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| `pixi.js@^8.17.0` | Node 20+, modern browsers (Chrome 91+, Firefox 89+, Safari 15+) | WebGL 2 required. Buenos Aires user base is modern enough; no IE concern. |
| `openmeteo@^1.2.3` | Node 20+, browsers with Fetch API + ArrayBuffer (all modern) | FlatBuffers dependency is bundled. Works in browser directly. |
| `chroma-js@^3.2.0` | Any modern JS environment | Ships ESM and CJS. Tree-shakeable in Vite. |
| `date-fns-tz@^3.2.0` | Works with native `Date` — no `date-fns` core required | v3 was a breaking change from v2; do not mix v2 patterns. |
| `vite@^8.0.0` | Node 20.19+ or 22.12+ | Use `.nvmrc` or `engines` field in `package.json` to enforce Node version |

---

## Open-Meteo Grid Strategy

For a Buenos Aires wind field with ~16 measurement points:

```
Buenos Aires bounding box:
  SW: -34.85°S, -58.85°W
  NE: -34.30°S, -58.25°W

Recommended grid: 4 columns × 4 rows = 16 points
Lat steps: -34.30, -34.47, -34.64, -34.85
Lng steps: -58.25, -58.45, -58.65, -58.85

Variables to request:
  current: wind_speed_10m, wind_direction_10m,
           wind_u_component_10m, wind_v_component_10m,
           weather_code, temperature_2m
```

All 16 points fit in a single `fetchWeatherApi()` call via array coordinates. The U/V components (not derived speed/direction) should be fetched for accurate vector field interpolation — bilinear interpolation on U and V separately, then derive magnitude at any point.

---

## Sources

- [mapbox/webgl-wind GitHub](https://github.com/mapbox/webgl-wind) — WebGL particle rendering approach, GLSL architecture (HIGH confidence)
- [How I built a wind map with WebGL — Vladimir Agafonkin](https://blog.mapbox.com/how-i-built-a-wind-map-with-webgl-b63022b5537f) — particle system design patterns (HIGH confidence)
- [PixiJS ParticleContainer v8 blog post](https://pixijs.com/blog/particlecontainer-v8) — 1M particle benchmark, static/dynamic property model (HIGH confidence)
- [PixiJS v8 latest release — pixi.js@8.17.0](https://github.com/pixijs/pixijs/releases) — current version confirmed (HIGH confidence)
- [open-meteo/typescript GitHub](https://github.com/open-meteo/typescript) — SDK v1.2.3, FlatBuffers, multi-coordinate arrays (HIGH confidence)
- [Open-Meteo docs](https://open-meteo.com/en/docs) — comma-separated coordinates, wind variable names, no-key policy (HIGH confidence)
- [Open-Meteo discussion #696](https://github.com/open-meteo/open-meteo/discussions/696) — multiple coordinates pattern, `cell_selection=nearest` (HIGH confidence)
- [chroma-js v3.2.0 releases](https://github.com/gka/chroma.js/releases) — latest version confirmed (HIGH confidence)
- [Vite getting started](https://vite.dev/guide/) — v8.0.0 current, Node 20.19+ requirement (HIGH confidence)
- [Vite static deploy to GitHub Pages](https://vite.dev/guide/static-deploy) — deployment workflow (HIGH confidence)
- [WebSearch: Canvas 2D particle limits] — ~5K particle ceiling at 60fps acknowledged by earth.nullschool.net (MEDIUM confidence, corroborated by Agafonkin article)
- [WebSearch: bilinear interpolation for wind fields] — standard technique confirmed across ESRI wind-js, academic references (MEDIUM confidence)

---

*Stack research for: Vientos de Buenos Aires — real-time wind particle visualization*
*Researched: 2026-03-14*
