# Architecture Research

**Domain:** Real-time wind field visualization — client-side web app
**Researched:** 2026-03-14
**Confidence:** HIGH (core patterns well-established via reference implementations: cambecc/earth, mapbox/webgl-wind, Esri/wind-js)

## Standard Architecture

### System Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                        DATA LAYER                                │
├──────────────────────────────────────────────────────────────────┤
│  ┌────────────────┐   ┌──────────────┐   ┌──────────────────┐   │
│  │  WeatherFetcher│   │ GridBuilder  │   │  TimeService     │   │
│  │  (Open-Meteo)  │   │ (coordinates)│   │  (suncalc)       │   │
│  └───────┬────────┘   └──────┬───────┘   └────────┬─────────┘   │
│          │                   │                     │             │
├──────────┴───────────────────┴─────────────────────┴────────────┤
│                      DOMAIN LAYER                                │
├──────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────┐     ┌────────────────────────────────┐  │
│  │   WindField         │     │   ThemeController              │  │
│  │   (VectorGrid +     │     │   (weather code + time-of-day  │  │
│  │    Interpolation)   │     │    → color palette + mode)     │  │
│  └──────────┬──────────┘     └────────────────┬───────────────┘  │
│             │                                  │                  │
├─────────────┴──────────────────────────────────┴─────────────────┤
│                    SIMULATION LAYER                               │
├──────────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────────┐    │
│  │               ParticleSystem                             │    │
│  │  (spawn / age / advect particles via WindField.lookup)   │    │
│  └──────────────────────────────┬───────────────────────────┘    │
│                                 │                                 │
├─────────────────────────────────┴─────────────────────────────────┤
│                     RENDERING LAYER                               │
├────────────────────────────────────────────────────────────────────┤
│  ┌──────────────────────┐   ┌──────────────────────────────────┐  │
│  │  CanvasRenderer      │   │  InfoPanel                       │  │
│  │  (trail clearing,    │   │  (speed / direction /            │  │
│  │   particle drawing)  │   │   temperature DOM overlay)       │  │
│  └──────────────────────┘   └──────────────────────────────────┘  │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| WeatherFetcher | Fetch current wind data for all grid points, refresh every 15 min | `fetch()` → Open-Meteo `/v1/forecast` with array of lat/lon |
| GridBuilder | Define the set of sampling coordinates covering CABA + GBA | Static config module with ~20–30 lat/lon pairs |
| TimeService | Compute sunrise/sunset for Buenos Aires, expose current phase (day/golden/night) | `suncalc` library; runs on load + interval |
| WindField | Hold the raw vector readings, expose `interpolate(x, y)` for any canvas point | 2D grid + bilinear interpolation |
| ThemeController | Map (weather_code × time_phase) → CSS color palette + dark/light mode flag | Pure function + CSS custom properties |
| ParticleSystem | Maintain particle pool, advance positions using WindField each frame | Object array with age, x, y, vx, vy |
| CanvasRenderer | Clear trail with semi-transparent fill, draw particle positions, apply theme colors | Canvas 2D API + `requestAnimationFrame` loop |
| InfoPanel | Show speed/direction/temperature; update on data refresh | Minimal DOM overlay |

## Recommended Project Structure

```
src/
├── data/
│   ├── fetcher.js          # Open-Meteo API calls, retry logic, 15-min scheduler
│   ├── grid.js             # Hard-coded GBA sampling coordinates (~25 points)
│   └── cache.js            # In-memory last-good data store (fallback on fetch fail)
├── wind/
│   ├── wind-field.js       # VectorGrid: stores readings, exposes interpolate(x,y)
│   └── interpolation.js    # Bilinear interpolation math (pure functions)
├── particles/
│   ├── particle-system.js  # Pool management: spawn, age, reset, advect
│   └── particle.js         # Single particle state shape (x, y, age, speed)
├── rendering/
│   ├── renderer.js         # rAF loop: clear → update particles → draw particles
│   └── canvas-setup.js     # Canvas sizing, DPI handling, resize observer
├── theme/
│   ├── theme-controller.js # (weather_code, time_phase) → theme object
│   ├── palettes.js         # Color definitions per weather condition
│   └── time-service.js     # suncalc wrapper: sunrise/sunset → phase enum
├── ui/
│   └── info-panel.js       # DOM update for speed/direction/temperature display
├── config.js               # Grid bounds, particle count, refresh interval constants
└── main.js                 # Wires everything together, kicks off fetch + rAF loop
```

### Structure Rationale

- **data/:** Completely decoupled from rendering. Can be replaced with a different API without touching any visual code.
- **wind/:** Pure domain logic. WindField knows nothing about Canvas or particles — it just stores vectors and answers "what is the wind at this point?"
- **particles/:** Isolated simulation. ParticleSystem only calls `WindField.interpolate()` — no Canvas API knowledge.
- **rendering/:** Only component that touches the Canvas. Receives particle positions and theme, draws them.
- **theme/:** Pure function layer. Given (weatherCode, timePhase) returns colors. Stateless and testable.

## Architectural Patterns

### Pattern 1: Trail Rendering via Semi-Transparent Clear

**What:** Instead of `clearRect()` each frame, fill the canvas with a semi-transparent background color. Older particle positions fade gradually, producing the characteristic "wind trail" effect.

**When to use:** Always — this is the defining visual technique of wind particle maps (cambecc/earth, hint.fm wind map both use it).

**Trade-offs:** Extremely cheap (one `fillRect` per frame). Trail persistence is controlled by the alpha value (0.05 = long trails, 0.15 = short trails). Cannot be used with a CSS background — the canvas itself must carry the background color.

**Example:**
```javascript
// renderer.js — called every frame before drawing particles
function clearTrail(ctx, backgroundColor, trailAlpha) {
  ctx.fillStyle = `rgba(${backgroundColor}, ${trailAlpha})`;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}
```

### Pattern 2: Bilinear Interpolation of Vector Grid

**What:** Sample wind data at ~25 discrete geographic points. Map those geographic coordinates to canvas pixel coordinates. For any particle at pixel (px, py), find the four surrounding grid cells and bilinearly interpolate U (east-west) and V (north-south) components.

**When to use:** Any time the data grid is coarser than the canvas. For ~25 Open-Meteo points over a ~60km area at typical screen resolution, every particle requires interpolation.

**Trade-offs:** Adds smoothness and organic motion that nearest-neighbor lookup cannot produce. CPU cost per frame scales with particle count, not grid size. For ~5000 particles, cost is negligible on modern hardware.

**Example:**
```javascript
// interpolation.js
function bilinearInterpolate(x, y, x0, y0, x1, y1, q00, q10, q01, q11) {
  const tx = (x - x0) / (x1 - x0);
  const ty = (y - y0) / (y1 - y0);
  return (1 - tx) * (1 - ty) * q00
       + tx       * (1 - ty) * q10
       + (1 - tx) * ty       * q01
       + tx       * ty       * q11;
}

// wind-field.js — given canvas pixel coords
function lookup(px, py) {
  const [col, row, tx, ty] = toGridFraction(px, py);
  const u = bilinearInterpolate(tx, ty, ...surroundingU(col, row));
  const v = bilinearInterpolate(tx, ty, ...surroundingV(col, row));
  return { u, v };
}
```

### Pattern 3: Particle Age + Random Respawn

**What:** Each particle has a maximum lifetime (e.g., 80–120 frames, randomised). On death, it respawns at a random canvas position. This prevents particles from pooling in wind convergence zones and ensures continuous coverage of the canvas.

**When to use:** Always — without this, particles drain to convergence zones within seconds.

**Trade-offs:** Age randomization at spawn (not all particles born at frame 0) is critical to avoid synchronized mass-respawn visual glitch.

**Example:**
```javascript
// particle.js
function resetParticle(p, canvasWidth, canvasHeight, maxAge) {
  p.x = Math.random() * canvasWidth;
  p.y = Math.random() * canvasHeight;
  p.age = Math.floor(Math.random() * maxAge); // stagger ages
  p.maxAge = maxAge + Math.floor(Math.random() * 40);
}
```

### Pattern 4: Weather Theme as a Pure Function

**What:** Map `(weatherCode, timePhase)` to a `Theme` object containing particle color, trail color, background color, and opacity values. No side effects — the function returns a new theme object on every call.

**When to use:** Whenever weather or time changes. Call on data refresh and on sunrise/sunset transitions.

**Trade-offs:** Applying theme changes via CSS custom properties on `:root` allows the Canvas renderer to read theme from a single source of truth without being directly coupled to ThemeController.

**Example:**
```javascript
// theme-controller.js
const THEMES = {
  sunny_day:    { bg: '220,235,245', particle: '#4a90d9', trailAlpha: 0.07 },
  cloudy_day:   { bg: '180,190,200', particle: '#7a8a9a', trailAlpha: 0.08 },
  rainy_day:    { bg: '100,115,130', particle: '#5588aa', trailAlpha: 0.06 },
  stormy_day:   { bg: '60,70,80',   particle: '#334455', trailAlpha: 0.05 },
  sunny_night:  { bg: '15,20,35',   particle: '#7799cc', trailAlpha: 0.06 },
  // ... etc
};

function resolveTheme(weatherCode, timePhase) {
  const condition = weatherCodeToCondition(weatherCode); // 'sunny'|'cloudy'|'rainy'|'stormy'
  const key = `${condition}_${timePhase}`;               // 'sunny_day', 'rainy_night', etc.
  return THEMES[key] ?? THEMES['cloudy_day'];
}
```

## Data Flow

### Initial Load Flow

```
main.js
  ↓ 1. GridBuilder.getCoordinates() → static lat/lon array
  ↓ 2. TimeService.init(BA_LAT, BA_LON) → sunrise/sunset times → timePhase
  ↓ 3. WeatherFetcher.fetchAll(coordinates) → raw API response array
  ↓ 4. WindField.build(rawData, coordinates) → populated vector grid
  ↓ 5. ThemeController.resolveTheme(weatherCode, timePhase) → theme object
  ↓ 6. CanvasRenderer.init(canvas, theme) → canvas sized, trail color set
  ↓ 7. ParticleSystem.init(count, canvas) → particle pool allocated
  ↓ 8. CanvasRenderer.startLoop(particleSystem, windField) → rAF loop begins
```

### Per-Frame Render Loop

```
requestAnimationFrame callback
  ↓ 1. CanvasRenderer.clearTrail(ctx, theme)           — semi-transparent fill
  ↓ 2. ParticleSystem.update(windField)                 — for each particle:
       ↓ WindField.interpolate(p.x, p.y) → {u, v}
       ↓ p.x += u * dt; p.y += v * dt; p.age++
       ↓ if (p.age > p.maxAge) resetParticle(p)
  ↓ 3. CanvasRenderer.drawParticles(ctx, particles, theme) — dot per particle
  ↓ 4. schedule next frame
```

### 15-Minute Data Refresh Flow

```
WeatherFetcher timer fires
  ↓ 1. WeatherFetcher.fetchAll(coordinates) → new raw data
  ↓ 2. WindField.update(newData)             — grid values replaced in place
  ↓ 3. TimeService.getPhase()               — recalculate (sunrise/sunset may have crossed)
  ↓ 4. ThemeController.resolveTheme(...)    → possibly new theme
  ↓ 5. CanvasRenderer.applyTheme(theme)     — update CSS custom props / trail color
  ↓ 6. InfoPanel.update(speed, direction, temp)
  (ParticleSystem keeps running uninterrupted — no reset needed)
```

### Day/Night Transition Flow

```
TimeService checks every 60 seconds
  ↓ if (currentPhase !== lastPhase):
     ↓ ThemeController.resolveTheme(currentWeatherCode, newPhase)
     ↓ CanvasRenderer.applyTheme(newTheme)   — smooth CSS transition handles visuals
     ↓ lastPhase = currentPhase
```

## Scaling Considerations

This is a fully static client-side app — there is no server to scale. The relevant scaling dimension is **rendering performance** (more particles = harder frame budget) and **API request rate** (more grid points = more Open-Meteo calls).

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 1,000–5,000 particles | Canvas 2D is sufficient. Default configuration. |
| 5,000–15,000 particles | Canvas 2D still viable on modern hardware. Enable OffscreenCanvas + Worker for particle updates off main thread. |
| 15,000+ particles | Switch to WebGL (mapbox/webgl-wind pattern): encode particle state as GPU texture, use two-pass GLSL shaders (update + draw). Requires GLSL knowledge. |
| Grid expansion > 50 points | Open-Meteo supports up to 1,000 lat/lon pairs per request. Single request is fine. |

### Scaling Priorities

1. **First bottleneck:** Canvas 2D draw calls per frame. Fix: OffscreenCanvas in a Worker for particle state updates, transferring positions back to main thread for rendering.
2. **Second bottleneck:** If reaching 10k+ particles, Canvas 2D itself becomes the bottleneck. Fix: WebGL with GPU particle state textures.

For Buenos Aires metro area at a reasonable visual density, **2,000–4,000 particles is sufficient**. Canvas 2D handles this comfortably at 60fps on all modern devices. Do not pre-optimize to WebGL.

## Anti-Patterns

### Anti-Pattern 1: Fetching One Point at a Time

**What people do:** Issue one `fetch()` call per grid coordinate in sequence or parallel.

**Why it's wrong:** Open-Meteo accepts an array of coordinates in a single request. Issuing 25 separate requests adds unnecessary latency, consumes more network resources, and approaches rate limits faster (600 requests/minute free tier).

**Do this instead:** Build a single URL with arrays: `?latitude=a,b,c&longitude=x,y,z&current=wind_speed_10m,wind_direction_10m,weather_code`

### Anti-Pattern 2: Resetting Particles on Data Refresh

**What people do:** Clear and reinitialize the particle pool whenever new wind data arrives.

**Why it's wrong:** Causes a visible visual flash or discontinuity every 15 minutes. The particle simulation does not need to restart — the WindField simply changes the velocity field that particles sample.

**Do this instead:** Update WindField vectors in-place. Running particles will naturally transition to new trajectories over the next few seconds as they read fresh interpolated values.

### Anti-Pattern 3: Nearest-Neighbor Lookup Instead of Interpolation

**What people do:** For a particle at position (px, py), find the single closest grid point and use that wind vector directly.

**Why it's wrong:** Creates harsh visible grid boundaries where wind snaps discontinuously between values. The visualization looks pixelated and fake.

**Do this instead:** Always use bilinear interpolation across the four surrounding grid cells. The math is 20 lines of code and the visual quality improvement is dramatic.

### Anti-Pattern 4: clearRect() Each Frame

**What people do:** `ctx.clearRect(0, 0, w, h)` before drawing particles.

**Why it's wrong:** Eliminates all previous particle positions instantly. The defining visual quality of wind maps — the flowing trail effect — requires that old positions persist briefly. Without trails, the visualization looks like a random dot scatter, not wind.

**Do this instead:** Semi-transparent background fill (`fillRect` with alpha 0.05–0.10). The trail length is tunable via the alpha value.

### Anti-Pattern 5: Hardcoding Colors in the Renderer

**What people do:** Embed `#4a90d9` or other color literals directly inside the particle draw code.

**Why it's wrong:** Makes it impossible to change the theme without modifying the renderer. The theme system becomes coupled to rendering.

**Do this instead:** Pass a `theme` object to the renderer. The renderer only calls `ctx.fillStyle = theme.particleColor` — it has no knowledge of what weather condition or time of day produced that color.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Open-Meteo `/v1/forecast` | Single GET with array params, `current` variables, no API key | `cell_selection=nearest` recommended for grid accuracy; free tier: 5,000 calls/hour, 600/minute |
| `suncalc` npm library | Import in TimeService; call `SunCalc.getTimes(date, lat, lon)` | Returns sunrise, sunset, golden hour, dusk — no network call, pure math |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| WeatherFetcher → WindField | Direct method call: `WindField.update(rawData)` | WindField owns data parsing; Fetcher only passes raw JSON |
| WindField → ParticleSystem | WindField exposes `interpolate(x, y)` only; ParticleSystem calls it per-particle per-frame | No coupling to grid structure |
| ThemeController → CanvasRenderer | ThemeController returns a plain object; Renderer receives it as argument | CanvasRenderer never imports ThemeController |
| TimeService → ThemeController | ThemeController is called with `(weatherCode, timePhase)` — TimeService supplies timePhase | TimeService has no knowledge of colors |
| ParticleSystem → CanvasRenderer | Renderer receives particle array (read-only); does not modify particle state | Clear separation of simulation vs. drawing |

## Build Order (Phase Dependencies)

The component graph has a clear dependency order that should drive implementation phases:

```
Phase 1 — Foundation (no dependencies)
  GridBuilder       static lat/lon config
  config.js         constants (particle count, refresh interval, grid bounds)

Phase 2 — Data (depends on GridBuilder)
  WeatherFetcher    fetch + parse Open-Meteo response
  Cache             last-good data fallback

Phase 3 — Domain (depends on Data)
  WindField         VectorGrid + bilinear interpolation
  TimeService       suncalc sunrise/sunset

Phase 4 — Visual Logic (depends on WindField + TimeService)
  ThemeController   weather condition + time → color palette
  ParticleSystem    particle pool + advection loop

Phase 5 — Rendering (depends on ParticleSystem + ThemeController)
  CanvasRenderer    rAF loop, trail clear, draw particles
  InfoPanel         DOM overlay

Phase 6 — Integration (depends on all)
  main.js           wire everything, handle refresh cycle
```

Each phase produces a testable unit before the next begins. WindField can be verified by logging interpolated vectors. ParticleSystem can be tested against a synthetic constant-wind field before real data is connected.

## Sources

- [mapbox/webgl-wind — GPU wind particle reference architecture](https://github.com/mapbox/webgl-wind)
- [cambecc/earth — event-driven wind viz, bilinear interpolation, layered canvas](https://github.com/cambecc/earth)
- [Esri/wind-js — Canvas 2D wind particle on mapping layer](https://github.com/Esri/wind-js)
- [How I built a wind map with WebGL — Agafonkin/Mapbox](https://blog.mapbox.com/how-i-built-a-wind-map-with-webgl-b63022b5537f)
- [Open-Meteo: multiple coordinates per request discussion](https://github.com/open-meteo/open-meteo/discussions/696)
- [mourner/suncalc — sunrise/sunset JavaScript library](https://github.com/mourner/suncalc)
- [MDN: requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame)
- [WebGL vs Canvas 2D performance analysis](https://semisignal.com/a-look-at-2d-vs-webgl-canvas-performance/)

---
*Architecture research for: real-time wind field visualization web app (Vientos de Buenos Aires)*
*Researched: 2026-03-14*
