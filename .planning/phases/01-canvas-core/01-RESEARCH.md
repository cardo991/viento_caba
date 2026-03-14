# Phase 1: Canvas Core - Research

**Researched:** 2026-03-14
**Domain:** Canvas 2D particle simulation, procedural noise, wind field interpolation, Vite 8 + TypeScript
**Confidence:** HIGH (core stack), MEDIUM (particle style patterns), HIGH (pitfalls)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **Rendering Approach:** Canvas 2D for particle rendering (WebGL deferred to v2 per PERF-01)
- **Trail fading:** Semi-transparent canvas clear (globalAlpha approach referenced, but STATE.md corrects to `clearRect + SVG background redraw each frame` — avoids gray remnant bug)
- **Animation loop:** requestAnimationFrame targeting 60fps
- **Wind field:** Synthetic UV vector field using procedural noise (Perlin/simplex) for spatially-coherent wind patterns
- **Vector field interpolation:** Bilinear interpolation between grid points (REND-02) — never interpolate raw wind degrees
- **Canvas sizing:** Full viewport (100vw x 100vh) with `devicePixelRatio` scaling for HiDPI/Retina (REND-03); resize on `window resize`
- **Performance adaptation:** Measure frame times to detect device capability; dynamically adjust particle count (REND-04); target smooth 60fps on mid-range mobile
- **Particle styles:** Points (default), hexagons, ribbons, organic shapes — UI selector for switching (REND-05, REND-06)

### Claude's Discretion

- Specific noise algorithm choice (Perlin vs simplex vs other)
- Particle lifecycle details (spawn, age, fade, respawn)
- Exact particle count ranges for performance tiers
- UI placement and design of the style selector
- Project scaffolding (bundler, folder structure, dependencies)

### Deferred Ideas (OUT OF SCOPE)

- Real API wind data integration (Phase 2)
- Weather-adaptive color palettes (Phase 3)
- Day/night automatic mode switching (Phase 3)
- Buenos Aires geographic outline (Phase 3)
- Info panel with wind speed/direction/temperature (Phase 2)
- Sudestada label (Phase 3)
- WebGL rendering path (v2)
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| REND-01 | Canvas renders animated particles at 60fps with smooth trail fading | rAF loop + clearRect trail pattern; adaptive particle count |
| REND-02 | Vector field uses bilinear interpolation of U/V components between grid points | Bilinear interpolation math; UV-separate interpolation prevents direction wraparound |
| REND-03 | Canvas adapts to viewport with HiDPI/Retina support (devicePixelRatio) | Standard dpr pattern: canvas width/height = CSS size × dpr, then ctx.scale(dpr, dpr) |
| REND-04 | Particle count dynamically adapts based on device capability | Frame time measurement via performance.now(); tier thresholds for particle budgets |
| REND-05 | User can choose between multiple particle shapes (points, hexagons, ribbons, organic) | Canvas 2D path drawing; bezier curves for organic shapes; hexagon math; ribbon as line segments |
| REND-06 | Particle style selector accessible from UI | Simple HTML overlay with buttons/select; pointer-events handling |
</phase_requirements>

---

## Summary

Phase 1 builds a pure Canvas 2D particle simulation engine against a synthetic wind field. No framework is needed for rendering — the browser's native `CanvasRenderingContext2D` API is the correct tool here. The initial project selection of "PixiJS 8" in the stack notes is **not applicable** for this phase: PixiJS 8's Canvas 2D renderer is experimental and incomplete as of December 2025 (GitHub issue #10614 still unresolved), and PixiJS 8 is primarily a WebGL/WebGPU renderer. Phase 1 uses plain Canvas 2D; PixiJS 8 remains a future option for the v2 WebGL path.

The wind field is generated with `simplex-noise` v4 (jwagner), which is faster and has fewer directional artifacts than classic Perlin noise. Particles query the synthetic field for a UV vector at their current position, advance by that vector scaled by speed, and are respawned at a random position when they age out or leave the canvas. Trail fading is achieved with `clearRect` followed by redrawing the (opaque) background each frame — NOT the alpha-fillRect approach, which causes a well-documented gray remnant bug in most browsers.

The biggest gotcha in this domain is interpolating wind *angles* directly: crossing from 350° to 10° (nearly north) would average to 180° (south) instead of ~0° (north). The solution is to always interpolate U (east component) and V (north component) separately and only compute the display angle from the resulting vector — this is already locked in the decisions.

**Primary recommendation:** Scaffold with `npm create vite@latest -- --template vanilla-ts`, use `simplex-noise` for the field, implement the particle loop entirely with Canvas 2D APIs, and structure the code in three clean modules: `WindField`, `ParticleSystem`, and `Renderer`.

---

## Stack Conflict: PixiJS 8

**IMPORTANT for Planner:** STATE.md records "PixiJS 8" as part of the initial stack selection, but this conflicts with the locked decision of "Canvas 2D rendering."

- PixiJS 8 is a WebGL-first renderer. Its Canvas 2D fallback is experimental (added in v8.16.0 but documented as "early, experimental release" that "doesn't cover every feature").
- The Canvas 2D fallback community discussion (GitHub issue #10614) noted as of December 2025: "We've tried several attempts to get this project going, but haven't found someone who can commit the time."
- **Decision:** For Phase 1, do NOT install or use PixiJS. Use the browser's native Canvas 2D API directly. PixiJS 8 remains on the roadmap for the v2 WebGL upgrade path (PERF-01).

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| vite | 8.x (current stable) | Build tool and dev server | Rolldown-powered, fastest builds; vanilla-ts template works perfectly for this project |
| typescript | 5.x (bundled with Vite) | Type safety | Project decision |
| simplex-noise | 4.0.3 | Procedural 2D noise for synthetic wind field | Faster than Perlin, fewer directional artifacts, ~73M ops/sec, TypeScript-first, zero deps |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @types/node | latest | Node type defs | Optional; only if using Node-specific APIs in Vite config |
| vitest | 3.x | Unit test runner | Testing WindField math and particle logic (co-installed with Vite ecosystem) |
| vitest-canvas-mock | latest | Canvas 2D mock for Vitest | Required because jsdom doesn't implement CanvasRenderingContext2D |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| simplex-noise | open-simplex-noise | OpenSimplex avoids patent concerns (Perlin patent expired 2022 anyway); simplex-noise is faster and more widely used |
| simplex-noise | custom Perlin | More computation per sample (4 vs 3 gradient lookups in 2D), visible grid artifacts |
| Vitest | Jest | Vitest shares Vite config, faster HMR integration, native ESM — no reason to use Jest here |
| plain Canvas 2D | PixiJS 8 Canvas mode | PixiJS Canvas mode is experimental; for plain 2D particles the overhead is not justified |

**Installation:**

```bash
npm create vite@latest vientos-de-bsas -- --template vanilla-ts
cd vientos-de-bsas
npm install simplex-noise
npm install --save-dev vitest vitest-canvas-mock @vitest/coverage-v8
```

---

## Architecture Patterns

### Recommended Project Structure

```
src/
├── wind/
│   ├── WindField.ts          # Synthetic field generation (simplex noise + UV grid)
│   └── interpolate.ts        # Bilinear interpolation of U/V components
├── particles/
│   ├── ParticleSystem.ts     # Particle lifecycle: spawn, advance, age, respawn
│   └── particleStyles.ts     # Drawing functions per style (point, hex, ribbon, organic)
├── renderer/
│   ├── Canvas.ts             # Canvas setup: full-viewport, dpr scaling, resize
│   └── Renderer.ts           # rAF loop, trail fading, orchestrates wind + particles
├── ui/
│   └── StyleSelector.ts      # Overlay UI: style picker, event wiring
├── utils/
│   └── performance.ts        # Frame time sampling, device tier detection
└── main.ts                   # Entry point: wires all modules together
tests/
├── wind/
│   ├── WindField.test.ts
│   └── interpolate.test.ts
└── particles/
    └── ParticleSystem.test.ts
```

### Pattern 1: Wind Field as UV Grid

**What:** A 2D array of `{u, v}` vectors covering screen space, regenerated from simplex noise. U = east/west component, V = north/south component.

**When to use:** Always — this is the core data structure that all particles query.

**Example:**

```typescript
// Source: simplex-noise v4 official API + wind-js pattern
import { createNoise2D } from 'simplex-noise';

interface UVVector { u: number; v: number; }

class WindField {
  private noise2D = createNoise2D();
  private grid: UVVector[][] = [];
  private cols: number;
  private rows: number;

  constructor(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
    this.generate();
  }

  generate(time = 0): void {
    this.grid = Array.from({ length: this.rows }, (_, row) =>
      Array.from({ length: this.cols }, (_, col) => ({
        u: this.noise2D(col * 0.05, row * 0.05 + time * 0.001),
        v: this.noise2D(col * 0.05 + 100, row * 0.05 + time * 0.001),
      }))
    );
  }

  // Returns interpolated UV vector for any (x, y) in pixel space
  sample(x: number, y: number, width: number, height: number): UVVector {
    const fx = (x / width) * (this.cols - 1);
    const fy = (y / height) * (this.rows - 1);
    return bilinearInterpolate(this.grid, fx, fy);
  }
}
```

### Pattern 2: Bilinear UV Interpolation

**What:** Sample the 4 nearest grid corners' U and V components, interpolate each independently using fractional grid coordinates.

**When to use:** Every particle position update — prevents grid artifacts and direction discontinuities.

**Example:**

```typescript
// Bilinear interpolation — ALWAYS on U and V separately, never on angle
function bilinearInterpolate(grid: UVVector[][], fx: number, fy: number): UVVector {
  const x0 = Math.floor(fx), x1 = Math.min(x0 + 1, grid[0].length - 1);
  const y0 = Math.floor(fy), y1 = Math.min(y0 + 1, grid.length - 1);
  const tx = fx - x0;
  const ty = fy - y0;

  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  const u = lerp(
    lerp(grid[y0][x0].u, grid[y0][x1].u, tx),
    lerp(grid[y1][x0].u, grid[y1][x1].u, tx),
    ty
  );
  const v = lerp(
    lerp(grid[y0][x0].v, grid[y0][x1].v, tx),
    lerp(grid[y1][x0].v, grid[y1][x1].v, tx),
    ty
  );
  return { u, v };
}
```

### Pattern 3: Canvas Setup (HiDPI + Resize)

**What:** Canvas physical resolution = CSS resolution × devicePixelRatio; CSS size stays 100vw × 100vh.

**When to use:** Always, at init and on every resize event.

**Example:**

```typescript
// Source: web.dev/articles/canvas-hidipi
function setupCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();

  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  canvas.style.width = rect.width + 'px';
  canvas.style.height = rect.height + 'px';

  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);
  return ctx;
}

// CSS: canvas { width: 100vw; height: 100vh; display: block; }
```

### Pattern 4: Trail Fading (Correct Approach)

**What:** Each frame, clear the canvas fully with `clearRect`, then redraw the background (solid fill or SVG), then draw particles on top. This is the approach recorded in STATE.md as correct.

**When to use:** Every animation frame.

**Example:**

```typescript
function renderFrame(ctx: CanvasRenderingContext2D, width: number, height: number,
                     bgColor: string, particles: Particle[]): void {
  // Step 1: clear
  ctx.clearRect(0, 0, width, height);

  // Step 2: draw opaque background — this creates the "fade" by showing
  // only current particle positions, but older trail segments can be retained
  // via a separate offscreen trail canvas blended in.
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  // Step 3: draw particles on top
  for (const p of particles) {
    drawParticle(ctx, p);
  }
}
```

**Note on trail retention:** For the "living trail" aesthetic, use a two-canvas compositing approach:
- `trailCanvas` (offscreen): accumulates particle positions; each frame apply a semi-transparent fill over it to fade older trails
- `displayCanvas` (on-screen): composites opaque background + trail canvas + current particle positions

This gives trails that fade naturally without the gray-remnant bug affecting the background.

### Pattern 5: Adaptive Performance

**What:** Measure rolling average of frame deltas; if consistently above budget, reduce particle count; if consistently below, increase it.

**When to use:** Running continuously in the animation loop.

**Example:**

```typescript
// Source: performance measurement pattern
class PerformanceAdapter {
  private frameTimes: number[] = [];
  private readonly WINDOW = 30; // rolling average over 30 frames
  private readonly TARGET_MS = 16.67; // 60fps budget

  record(delta: number): void {
    this.frameTimes.push(delta);
    if (this.frameTimes.length > this.WINDOW) this.frameTimes.shift();
  }

  get averageMs(): number {
    return this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
  }

  // Returns adjustment factor: <1 = reduce particles, >1 = add particles
  get adjustment(): number {
    const avg = this.averageMs;
    if (avg > this.TARGET_MS * 1.3) return 0.8;   // >130% of budget: reduce 20%
    if (avg < this.TARGET_MS * 0.7) return 1.2;   // <70% of budget: add 20%
    return 1.0;
  }
}

// Recommended particle count tiers (Claude's discretion):
// Low-end mobile:   300-500 particles
// Mid-range mobile: 800-1200 particles
// Desktop:          1500-3000 particles
```

### Anti-Patterns to Avoid

- **Interpolating wind angle (degrees/radians) directly:** Averaging 350° and 10° gives 180° (opposite direction). Always interpolate U/V, compute angle last.
- **`fillRect` with globalAlpha for trail fading:** Produces gray remnants in most browsers because floating-point alpha accumulation never fully reaches the background color. Use clearRect + two-canvas compositing instead.
- **Fixed particle count:** Without adaptive scaling, mid-range mobile will drop frames or high-end desktop will look sparse. Start adaptive from day one.
- **Skipping devicePixelRatio:** On Retina displays the canvas will render at half the physical resolution and appear blurry.
- **Hardcoding canvas size on init:** Window resize (and mobile orientation change) must re-run the full canvas setup including dpr recalculation.
- **Querying simplex noise with same (x, y) for both U and V:** The two noise functions must use offset seeds or coordinate offsets (e.g., `+100` on one axis) to avoid U and V being correlated.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Procedural noise for wind field | Custom Perlin/value noise | `simplex-noise` v4 | 73M ops/sec, zero deps, TypeScript-first, patent-free, battle-tested |
| Build system / module bundling | Custom webpack config | Vite 8 vanilla-ts template | Zero config to useful; HMR; tree-shaking; GitHub Pages build built-in |
| Canvas test mocking | Manual HTMLCanvasElement stub | `vitest-canvas-mock` | Mocking canvas APIs correctly is subtle; covers getContext, 2D context methods |

**Key insight:** The noise algorithm is the only real "library" needed for the core logic. Everything else is native Canvas 2D API plus vanilla TypeScript. The simplicity is a feature — it avoids the mismatch of using a WebGL framework (PixiJS) in Canvas 2D degraded mode.

---

## Common Pitfalls

### Pitfall 1: UV Circular Wraparound at Direction Crossings

**What goes wrong:** Interpolating wind direction as a scalar angle (degrees or radians) produces wildly incorrect vectors near 0°/360° boundary. A wind field transitioning from 350° (NNW) to 10° (NNE) interpolates to 180° (S) — particles flow backward.

**Why it happens:** The decision to interpolate angle directly instead of Cartesian components.

**How to avoid:** Always store and interpolate U (east component) and V (north component) separately. Derive display angle from `Math.atan2(v, u)` only when needed for visualization.

**Warning signs:** Particles reversing direction at seemingly arbitrary field positions; smooth field looking like it has hidden seams.

### Pitfall 2: Gray Remnant from Alpha-Based Trail Fading

**What goes wrong:** Using `ctx.fillStyle = 'rgba(0,0,0,0.05); ctx.fillRect(...)` to fade trails causes a persistent gray haze that never fully fades to pure background color, especially visible against dark or saturated backgrounds.

**Why it happens:** Floating-point alpha blending: multiplying by 0.95 each frame approaches but never reaches 0. Canvas compositing rounds in 8-bit per channel — values like `rgba(12, 12, 12, 1)` stay permanently.

**How to avoid:** Use the two-canvas compositing approach (trail canvas + display canvas) or accept that the background color must match the remnant color. STATE.md records this decision: "clearRect + SVG background redraw each frame."

**Warning signs:** Trail fog that appears grayish even on a pure black background; particles leaving "ghost" imprints that don't fully disappear.

### Pitfall 3: PixiJS 8 Canvas 2D Mode

**What goes wrong:** Installing PixiJS 8 and expecting Canvas 2D to work as a first-class renderer. The Canvas fallback is experimental as of 8.16.0 and has incomplete feature coverage.

**Why it happens:** PixiJS 8 was listed in initial stack notes but is fundamentally a WebGL/WebGPU renderer.

**How to avoid:** Do not install PixiJS for Phase 1. Use native Canvas 2D API. PixiJS is the v2 WebGL upgrade path.

**Warning signs:** Import errors, missing canvas context methods, unexpected rendering differences between environments.

### Pitfall 4: Canvas Blurriness on Retina Displays

**What goes wrong:** Canvas renders at CSS pixel resolution instead of physical pixel resolution — images appear 2x or 3x blurry on HiDPI screens.

**Why it happens:** `canvas.width` and `canvas.height` default to CSS pixels; devicePixelRatio is not applied.

**How to avoid:** On every resize, set `canvas.width = cssWidth * dpr`, `canvas.height = cssHeight * dpr`, call `ctx.scale(dpr, dpr)`, and set CSS `width`/`height` back to the CSS values.

**Warning signs:** Particle dots look fuzzy compared to crisp HTML text; the canvas looks soft/blurry on Mac/iPhone while being fine on standard monitors.

### Pitfall 5: Particle Count Not Adaptive from Day One

**What goes wrong:** Hard-coding a fixed particle count (e.g., 1000) works fine in development on a desktop but drops frames on mid-range mobile or looks sparse on high-end desktop.

**Why it happens:** Premature optimization avoidance, or testing only on one device class.

**How to avoid:** Implement the frame-time rolling average from the start. Use three particle tiers. The adaptation logic is ~20 lines and prevents costly retrofitting.

**Warning signs:** Frame drops on mobile during demos; stakeholders requesting "more particles" on desktop.

### Pitfall 6: Correlated U and V Noise

**What goes wrong:** Calling `noise2D(x * scale, y * scale)` for both U and V with no offset — U and V become identical, so all particles move at 45° diagonals.

**Why it happens:** Forgetting to differentiate the two noise queries.

**How to avoid:** Offset coordinates for V: `u = noise2D(x * scale, y * scale)`, `v = noise2D(x * scale + 100, y * scale + 100)`. Or use a separate seeded PRNG instance per component.

**Warning signs:** Wind field looks like perfectly diagonal lines; no rotational flow structure visible.

---

## Code Examples

Verified patterns from official sources:

### Simplex Noise Initialization (simplex-noise v4 API)

```typescript
// Source: https://github.com/jwagner/simplex-noise.js
import { createNoise2D } from 'simplex-noise';

// Two separate noise functions to avoid U/V correlation
const noiseU = createNoise2D(); // default random seed
const noiseV = createNoise2D(); // different internal state

// Sample: returns value in [-1, 1]
const u = noiseU(col * 0.04, row * 0.04);
const v = noiseV(col * 0.04 + 100, row * 0.04 + 100);
```

### Canvas HiDPI Setup

```typescript
// Source: https://web.dev/articles/canvas-hidipi
const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const dpr = window.devicePixelRatio || 1;

function resizeCanvas(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // replaces scale to avoid compounding
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
```

### rAF Loop with Delta Time

```typescript
// Standard requestAnimationFrame loop
let lastTime = 0;

function loop(timestamp: number): void {
  const delta = timestamp - lastTime;
  lastTime = timestamp;

  performanceAdapter.record(delta);
  windField.generate(timestamp); // optional: evolve field over time
  particleSystem.update(delta, windField);
  renderer.draw();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
```

### Hexagon Particle Drawing

```typescript
// Hexagon at particle position, oriented toward velocity direction
function drawHexagon(ctx: CanvasRenderingContext2D, x: number, y: number,
                     angle: number, size: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    const px = Math.cos(a) * size;
    const py = Math.sin(a) * size;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
```

### Ribbon Particle Drawing

```typescript
// Ribbon as a series of bezier segments along particle history
interface HistoryPoint { x: number; y: number; }

function drawRibbon(ctx: CanvasRenderingContext2D,
                    history: HistoryPoint[], width: number, alpha: number): void {
  if (history.length < 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(history[0].x, history[0].y);
  for (let i = 1; i < history.length - 1; i++) {
    const midX = (history[i].x + history[i + 1].x) / 2;
    const midY = (history[i].y + history[i + 1].y) / 2;
    ctx.quadraticCurveTo(history[i].x, history[i].y, midX, midY);
  }
  ctx.stroke();
  ctx.restore();
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Interpolate wind angle directly | Interpolate U/V components separately | Best practice from 2014 (Cameron Beccario, earth.nullschool.net) | Eliminates direction reversal at field boundaries |
| Alpha-fillRect trail fade | Two-canvas compositing (trail + display) | Documented as buggy since ~2015 (rectangleworld.com) | Eliminates gray remnant on any background color |
| Fixed particle count | Adaptive frame-budget-based scaling | Industry standard from ~2018 | Correct behavior on all device tiers without tuning |
| PixiJS for any canvas work | Native Canvas 2D for simple use cases; PixiJS for WebGL | Ongoing | Less dependency overhead; PixiJS v8 Canvas mode still experimental |
| Classic Perlin noise | Simplex noise (jwagner v4) | simplex-noise v4 released 2024 | Cleaner TypeScript API, faster, fewer directional artifacts |

**Deprecated/outdated:**
- `Perlin noise from scratch`: No reason to hand-roll when simplex-noise exists.
- `globalAlpha fillRect trail`: Bug-prone; use two-canvas compositing.
- `PixiJS for Phase 1`: Experimental Canvas mode; overhead not justified for native 2D.

---

## Open Questions

1. **Two-canvas compositing performance on mobile**
   - What we know: Two canvases (trail + display) with `drawImage` compositing adds one extra draw call per frame.
   - What's unclear: Whether this adds measurable overhead on low-end Android (vs single-canvas clearRect).
   - Recommendation: Implement the simpler single-canvas `clearRect + solid background` first; the trails will not accumulate but particles will be visible. Switch to two-canvas once the performance budget is established in Wave 1.

2. **Particle style: "organic shapes"**
   - What we know: Bezier curves can approximate organic, amoeba-like forms. Parametric functions (Lissajous, superellipse) produce varied shapes.
   - What's unclear: Which specific organic shape conveys "wind movement" best for the meditative aesthetic.
   - Recommendation: Claude's discretion — implement a rounded teardrop (circle + bezier tail tapering toward velocity direction) as the organic style.

3. **Simplex noise temporal evolution (time dimension)**
   - What we know: Passing `timestamp * 0.001` as a third argument to `noise3D` gives smoothly evolving field over time. `noise2D` is static.
   - What's unclear: Whether `simplex-noise` v4's `createNoise3D` is performant enough to run at 60fps over a full grid.
   - Recommendation: Start with 2D static field + periodic regeneration (every N seconds). If field feels static, upgrade to `noise3D` for continuous evolution.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 3.x (matches Vite 8) |
| Config file | `vitest.config.ts` — Wave 0 task |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run --coverage` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| REND-01 | rAF loop calls draw each frame, particles advance | unit | `npx vitest run tests/particles/ParticleSystem.test.ts` | Wave 0 |
| REND-02 | Bilinear U/V interpolation returns correct blended vector | unit | `npx vitest run tests/wind/interpolate.test.ts` | Wave 0 |
| REND-02 | UV interpolation: no wraparound — 350°/10° average is ~0°, not 180° | unit | `npx vitest run tests/wind/interpolate.test.ts` | Wave 0 |
| REND-03 | Canvas width = window.innerWidth × dpr after setup | unit | `npx vitest run tests/renderer/Canvas.test.ts` | Wave 0 |
| REND-04 | Particle count decreases when avg frame time > 130% target | unit | `npx vitest run tests/utils/performance.test.ts` | Wave 0 |
| REND-05 | Each style draws without throwing; hexagon has 6 segments | unit | `npx vitest run tests/particles/particleStyles.test.ts` | Wave 0 |
| REND-06 | Style selector triggers correct style change callback | unit | `npx vitest run tests/ui/StyleSelector.test.ts` | Wave 0 |
| REND-01 (visual) | 60fps on desktop with 1500 particles | manual | Open dev server, check DevTools Performance panel | N/A |
| REND-03 (visual) | Canvas is sharp on Retina display | manual | Open on MacBook/iPhone, verify no blur | N/A |

### Sampling Rate

- **Per task commit:** `npx vitest run --reporter=verbose`
- **Per wave merge:** `npx vitest run --coverage`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `vitest.config.ts` — Vitest + jsdom environment + vitest-canvas-mock setup
- [ ] `tests/wind/interpolate.test.ts` — covers REND-02 UV interpolation math
- [ ] `tests/wind/WindField.test.ts` — covers WindField.sample() returning valid UV range
- [ ] `tests/particles/ParticleSystem.test.ts` — covers REND-01 particle advance logic
- [ ] `tests/renderer/Canvas.test.ts` — covers REND-03 dpr scaling
- [ ] `tests/utils/performance.test.ts` — covers REND-04 adaptive logic
- [ ] `tests/particles/particleStyles.test.ts` — covers REND-05 style drawing
- [ ] `tests/ui/StyleSelector.test.ts` — covers REND-06 selector interaction
- [ ] `tests/setup.ts` — vitest-canvas-mock registration (imported in setupFiles)
- [ ] Framework install: `npm install --save-dev vitest vitest-canvas-mock @vitest/coverage-v8`

---

## Sources

### Primary (HIGH confidence)

- simplex-noise v4.0.3 README — https://github.com/jwagner/simplex-noise.js — API, seeding, performance numbers
- web.dev Canvas HiDPI — https://web.dev/articles/canvas-hidipi — devicePixelRatio pattern
- MDN devicePixelRatio — https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio — resize behavior, event handling
- Vite 8 official docs — https://vite.dev/guide/ — scaffolding, vanilla-ts template, base path
- PixiJS issue #10614 — https://github.com/pixijs/pixijs/issues/10614 — Canvas 2D support status (incomplete as of Dec 2025)

### Secondary (MEDIUM confidence)

- PixiJS 8.16.0 release notes — https://pixijs.com/blog/8.16.0 — Canvas renderer "early, experimental"
- Rectangle World blog on alpha-fade remnant bug — http://rectangleworld.com/blog/archives/871 — documented gray remnant pitfall
- Esri wind-js — https://github.com/Esri/wind-js — bilinear interpolation pattern for wind particles
- Joe Pavitt (Medium) — https://joepavitt.medium.com/developing-a-data-driven-2d-game-with-canvas-vue-d3-js-172570bcfa4 — Canvas wind animation with vector field
- vitest-canvas-mock — https://github.com/wobsoriano/vitest-canvas-mock — Canvas testing in Vitest

### Tertiary (LOW confidence)

- Performance adaptation tier thresholds (300/800/1500/3000) — derived from common practice; should be validated against actual device testing

---

## Metadata

**Confidence breakdown:**

- Standard stack: HIGH — Vite 8 and simplex-noise v4 are current, documented, stable
- Architecture (Canvas 2D patterns): HIGH — Established patterns with official documentation
- PixiJS conflict resolution: HIGH — Issue #10614 directly confirms Canvas 2D in PixiJS 8 is experimental/incomplete
- UV interpolation: HIGH — Canonical wind visualization best practice (earth.nullschool, Esri wind-js)
- Trail fading pitfall: HIGH — Documented bug with independent source (rectangleworld.com)
- Particle count tiers: LOW — Specific numbers are rule-of-thumb; validate against real devices
- Organic shape style: LOW — "Teardrop" recommendation is Claude's discretion without validated user testing

**Research date:** 2026-03-14
**Valid until:** 2026-06-14 (Vite major versions ship ~yearly; simplex-noise is stable; Canvas 2D API is stable)
