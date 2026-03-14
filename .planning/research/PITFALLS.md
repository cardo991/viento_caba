# Pitfalls Research

**Domain:** Real-time wind particle visualization web app (Canvas/WebGL, weather API, static deploy)
**Researched:** 2026-03-14
**Confidence:** HIGH (verified against official docs and primary implementation references)

---

## Critical Pitfalls

### Pitfall 1: Wind Direction Circular Interpolation Wraparound Bug

**What goes wrong:**
When interpolating wind direction between two grid points where one is near 0° and the other near 360° (e.g., 10° and 350°), naive linear interpolation travels the long way around (10 → 180 → 350) instead of the short path through north (10 → 0/360 → 350). Particles visually spin backwards. This is confirmed as a bug in production systems including EnergyPlus and Microsoft Flight Simulator.

**Why it happens:**
Developers treat wind direction as a scalar float and apply standard linear interpolation. Wind direction is circular data — 0° and 360° are the same angle, but arithmetic on raw degree values doesn't know this.

**How to avoid:**
Never interpolate wind direction degrees directly. Instead, decompose into U (east-west) and V (north-south) vector components before any interpolation:
```js
const u = speed * Math.sin(dirRad);
const v = speed * Math.cos(dirRad);
// interpolate u and v, then recompose
const interpDir = Math.atan2(interpU, interpV) * 180 / Math.PI;
```
This is the approach used by Mapbox's webgl-wind and earth.nullschool. The Open-Meteo API returns `wind_speed_10m` and `wind_direction_10m` — always convert to UV components before doing any bilinear grid interpolation.

**Warning signs:**
- Particles near CABA waterfront (often ~10–30° SE) occasionally "spin" 180° when wind shifts near 0/360
- Interpolated field looks wrong near north-pointing winds
- Particle trails show unexpected spiral artifacts at grid cell boundaries

**Phase to address:** Phase 1 (vector field construction and grid interpolation)

---

### Pitfall 2: Canvas 2D Particle Trails: Permanent Gray Remnants

**What goes wrong:**
The standard technique for wind particle trails is to fill the canvas with a semi-transparent black rectangle each frame (e.g., `ctx.fillStyle = 'rgba(0,0,0,0.05)'`) to create fade-out. In Chrome and Firefox, colors fade but never fully reach black — they stabilize at a gray value permanently. The canvas accumulates permanent ghost pixels that never disappear.

**Why it happens:**
Alpha compositing rounding: painting a low-alpha color over an existing color approaches but never reaches the target due to 8-bit per channel precision. Each frame: `new = old * 0.95 + black * 0.05`. With integer rounding this converges to gray, not black. Safari handles this differently, masking the bug during development.

**How to avoid:**
Use one of: (a) `ctx.clearRect()` on the full canvas each frame plus redrawing the map background — correct but redraws background every frame; (b) a separate offscreen canvas for trails with periodic full clears; (c) WebGL with proper blending where GPU floating point avoids the integer rounding trap; (d) keep a `particleAge` counter and hard-delete particles past their lifetime rather than relying on visual fade.

For this project (static map, no tile redraws), option (a) — clearRect + redraw static background — is simplest. The background is a fixed SVG/image of Buenos Aires, so re-drawing it is cheap.

**Warning signs:**
- Canvas looks fine in Safari dev tools but gray blobs appear in Chrome
- Long-running animation (>5 min) shows increasing gray haze across the canvas
- Particle trails don't fully disappear even when wind is set to zero

**Phase to address:** Phase 1 (canvas rendering loop) — test in Chrome on day 1

---

### Pitfall 3: WebGL Context Loss on Mobile with No Recovery

**What goes wrong:**
Mobile browsers (iOS Safari in particular) destroy the WebGL context when the app is backgrounded, another GPU-heavy app runs, or the device runs low on memory. Without a `webglcontextlost` handler, the canvas goes blank and never recovers. The user must reload the page.

**Why it happens:**
WebGL context loss is a normal browser event, not an error. By default, calling `preventDefault()` on the `webglcontextlost` event is required to signal intent to recover. Most tutorials omit this because it doesn't manifest on desktop.

**How to avoid:**
Add both handlers from day one:
```js
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  cancelAnimationFrame(animFrameId);
}, false);
canvas.addEventListener('webglcontextrestored', () => {
  initWebGL(); // reinitialize all buffers, shaders, textures
  startAnimation();
}, false);
```
Alternatively, for this project's scale (~5000 particles), Canvas 2D is sufficient and entirely avoids WebGL context loss. If WebGL is chosen, the recovery handler is non-negotiable.

**Warning signs:**
- Works fine on desktop, blank screen reported by mobile users
- iOS Safari console shows "WebGL: CONTEXT_LOST_WEBGL"
- Animation never restarts after phone lock/unlock

**Phase to address:** Phase 1 (rendering system setup) — decide Canvas 2D vs WebGL early; add recovery handler before any other mobile testing

---

### Pitfall 4: Open-Meteo Multi-Location Request Weight Miscalculation

**What goes wrong:**
Fetching a 4×4 grid of 16 wind measurement points every 15 minutes sounds trivial but each request is weighted by the formula `weight = nLocations × (nDays/14) × (nVariables/10)`. Requesting current + hourly data for 16 locations with 2 variables = `16 × (1/14) × (2/10) ≈ 0.23` calls per request. At 4 requests/hour × 24 hours = 96 requests/day — well within the 10,000/day free tier limit. The pitfall is fetching *more* time range or *more* variables than needed, silently burning through the daily quota.

**Why it happens:**
The API's rate limit calculation is non-obvious. Developers test with a single location and assume the same behavior for grids. Also, fetching a week of historical data to test interpolation logic can consume 50+ "calls" in one request.

**How to avoid:**
For current wind data only: use `&current=wind_speed_10m,wind_direction_10m` (not `&hourly=...`). This minimizes the time range multiplier. With 16 grid points and only `current` variables, each request costs approximately 0.03 API calls. Never request historical ranges longer than needed during development.

Confirmed free tier limits: 600 calls/minute, 5,000/hour, 10,000/day, 300,000/month.

**Warning signs:**
- Unexpected 429 HTTP errors in production (daily limit exceeded)
- API requests returning errors mid-day with no user-side explanation
- Development testing with large date ranges quietly draining daily quota

**Phase to address:** Phase 2 (API integration) — design the request shape before writing the fetch code

---

### Pitfall 5: Blurry Canvas on Retina/High-DPI Displays

**What goes wrong:**
A canvas element sized at 1920×1080 CSS pixels on a 2× Retina display renders at 1920×1080 physical pixels instead of 3840×2160. All particles and lines appear blurry/fuzzy. This is one of the most common canvas bugs and is invisible on non-Retina monitors.

**Why it happens:**
The canvas `width` and `height` attributes set the drawing buffer size, not the CSS display size. Without accounting for `devicePixelRatio`, the browser stretches the buffer to fill the CSS dimensions.

**How to avoid:**
```js
const dpr = window.devicePixelRatio || 1;
canvas.width = canvas.clientWidth * dpr;
canvas.height = canvas.clientHeight * dpr;
ctx.scale(dpr, dpr); // or gl.viewport(0, 0, canvas.width, canvas.height) for WebGL
```
Add a `resize` event listener that recalculates on window resize (including device rotation on mobile). Note: on very high DPI (dpr=3 on some Android), this triples the particle count needed to fill the canvas — budget accordingly.

**Warning signs:**
- App looks sharp on developer's non-Retina monitor, blurry on MacBook
- Particle dots appear as soft blobs rather than crisp points
- Screenshot has lower-than-expected resolution

**Phase to address:** Phase 1 (canvas setup) — one-time fix with permanent benefit

---

### Pitfall 6: Particle Count Fixed at Design-Time Causes Mobile Freeze

**What goes wrong:**
Setting `const PARTICLE_COUNT = 5000` works on a desktop GPU but causes mobile browsers to drop to 5–10 FPS or freeze entirely. iOS Safari's soft limit for canvas operations is significantly lower than desktop Chrome. The visualization becomes unusable on phones.

**Why it happens:**
Particle count is treated as a constant rather than a function of device capability. Mobile CPU/GPU performance is 5-10× lower than desktop for canvas-intensive tasks.

**How to avoid:**
Detect capability at startup and scale particle count:
```js
const isMobile = /Mobi|Android/i.test(navigator.userAgent) || window.innerWidth < 768;
const PARTICLE_COUNT = isMobile ? 1000 : 5000;
```
A better approach: start at a target FPS and dynamically reduce particle count if the loop can't maintain it. Use `performance.now()` to measure actual frame duration and shed particles when frame time exceeds 20ms (50fps threshold). Earth.nullschool uses approximately 5,000 particles as a practical ceiling.

**Warning signs:**
- Desktop FPS: 60, Mobile FPS: 8
- iOS Safari memory warning in console
- Phone gets warm after 30 seconds of animation

**Phase to address:** Phase 1 (particle system design) — bake in the scaling logic before writing the animation loop

---

### Pitfall 7: GitHub Pages Has No Server — No Runtime Environment Variables, No Proxy

**What goes wrong:**
Developers attempt to hide API keys, set CORS headers, or proxy API calls through a server-side route. None of these are possible on GitHub Pages. Any secrets committed to the repo are public. Any attempt to call APIs that don't allow CORS from browser origins will fail silently or with a CORS error.

**Why it happens:**
Muscle memory from server-rendered apps. Adding a `.env` file or an `api/` directory is meaningless on GitHub Pages.

**How to avoid:**
Open-Meteo is CORS-enabled and keyless — this is exactly why it was chosen for this project. Verify CORS headers are present before committing to a 3rd-party data source. Never add any API key to client-side code in a GitHub Pages project — it is publicly readable in the source.

For cache control: GitHub Pages caches assets for approximately 10 minutes with no override capability. Build in appropriate cache-busting for the JS bundle (content hash in filename via build tool), but accept that the API data itself (fetched at runtime) is not affected by this caching.

**Warning signs:**
- `Access-Control-Allow-Origin` missing from weather API response headers
- Trying to use `process.env.API_KEY` in browser JS (always `undefined`)
- Slow propagation of code changes to live site (10-minute CDN cache)

**Phase to address:** Phase 3 (deployment) — validate CORS on Open-Meteo before writing any fetch code in Phase 2

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Hard-coded grid coordinates | Faster initial development | Can't adjust coverage without code change | MVP only — externalize to config by Phase 2 |
| Single fetch for all 16 grid points in series | Simpler code | Total load time = 16 × single request latency (~8s) | Never — use `Promise.all()` from day one |
| `setInterval` instead of `requestAnimationFrame` | Easier to reason about timing | Doesn't pause when tab is hidden, wastes battery, no sync with display refresh | Never |
| Inline styles for day/night theme | Quick to prototype | CSS variable approach is much cleaner | Prototype only, refactor before Phase 2 |
| Skipping WebGL context loss handler | Saves ~20 lines | App goes blank on mobile background | Never if using WebGL |
| No `devicePixelRatio` handling | Canvas setup is simpler | Blurry on all Retina displays | Never |

---

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Open-Meteo multi-location | Fetching `&hourly=wind_speed_10m` and getting 168 hours of data when only current is needed | Use `&current=wind_speed_10m,wind_direction_10m` for real-time; adds `forecast_days=1` only if hourly is required |
| Open-Meteo from shared IP | Shared hosting (Vercel, CF Pages, Netlify) causes multiple users to share IP and hit rate limits | GitHub Pages serves static files, API calls come from user browsers — each user has their own IP. This is a non-issue for client-side calls |
| Open-Meteo batch request | Making 16 separate `fetch()` calls in a loop | Single request with comma-separated coordinates: `?latitude=lat1,lat2,...&longitude=lon1,lon2,...` |
| Open-Meteo response format | Assuming single-location JSON shape when batch returns array | Multi-location response is `[{latitude, longitude, current: {...}}, ...]` — index by position matches input order |
| Canvas `resize` event | Not re-initializing canvas dimensions on resize | Recalculate `canvas.width/height` and `ctx.scale()` in a debounced resize handler |

---

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Creating new `Path2D` objects every frame | CPU spikes, GC pauses every ~2 seconds | Pre-allocate particle geometry; update positions in a typed array | ~500+ particles |
| `ctx.save()` / `ctx.restore()` inside particle loop | Significant per-particle overhead | Set global canvas state once before loop; don't save/restore per particle | >100 particles |
| Fetching all 16 grid points in series | Page appears to "hang" for 4–8 seconds on load | `Promise.all()` for parallel fetch; show loading indicator | Any network latency |
| Storing particle positions as JS objects `{x, y, age}` | GC pressure from object allocation | Use `Float32Array` for position data; index with `i*3` pattern | >1000 particles |
| Re-parsing JSON response every animation frame | CPU waste; data doesn't change between 15-min updates | Parse once on fetch, store as typed array, only re-fetch on 15-min timer | Every frame |
| Calling `Date.now()` or `new Date()` every frame for day/night | Minor but avoidable allocation | Cache the theme value; re-evaluate only on fetch cycle or minute timer | Not a hard break, but measurable |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| No loading state on first visit | Blank canvas for 2–4 seconds while API fetches; user thinks app is broken | Show a minimal "Cargando viento..." overlay or skeleton state while first fetch completes |
| No stale-data indicator | User doesn't know if wind data is from 5 minutes ago or 2 hours ago (e.g., after phone sleep) | Show "Actualizado hace X min" with timestamp; make it prominent when data is >20 min old |
| Particle density doesn't communicate speed | 5 km/h and 80 km/h look similar if only direction varies | Scale particle speed (pixels/frame) with wind speed AND scale particle count/density — both together |
| Day/night transition fires on load | Page flashes from light to dark on initial render as JS reads Buenos Aires time | Compute day/night theme before first paint; embed it in the initial HTML `class` |
| Info panel covers particles | Overlaying text on top of the animated particles obscures the visualization | Position info panel at a corner with low opacity; ensure it doesn't cover the center of the GBA region |

---

## "Looks Done But Isn't" Checklist

- [ ] **Canvas clarity:** Tested on a Retina/HiDPI screen — verify `devicePixelRatio` scaling is applied
- [ ] **Wind direction accuracy:** Verified interpolation uses UV components, not raw degrees — test with north winds (near 0/360)
- [ ] **Mobile performance:** Tested on an actual phone (not browser DevTools emulation) — verify 30+ FPS with adaptive particle count
- [ ] **API batch fetch:** Verified all 16+ grid points fetched in a single `Promise.all()`, not serially — check Network tab
- [ ] **Data freshness:** Verified 15-minute auto-refresh actually fires (use a long-running tab test) — check with `setInterval` or `setTimeout` chain
- [ ] **Particle trail cleanup:** Run Chrome for 10 minutes — verify no permanent gray ghost pixels accumulate
- [ ] **Context loss recovery:** If using WebGL, verified `webglcontextlost` handler with `preventDefault()` is wired up
- [ ] **GitHub Pages deploy:** Verified the live URL (not localhost) can reach Open-Meteo API — CORS confirmed in production
- [ ] **Background tab behavior:** Verified animation pauses via `requestAnimationFrame` when tab is hidden — check battery behavior
- [ ] **Night/day on load:** Verified page renders with correct theme without a visible flash

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Wind direction interpolation bug found post-ship | MEDIUM | Refactor interpolation to UV decomposition; affects grid construction module only — isolated change |
| Canvas gray remnants in production | LOW | Switch from alpha-fade to `clearRect + redraw background` approach; 1–2 hour refactor |
| WebGL context loss reports from iOS users | LOW (if Canvas 2D used), HIGH (if WebGL without handler) | Add context lost/restored event handlers; or migrate particle rendering to Canvas 2D |
| Open-Meteo rate limit hit | LOW | Switch from `&hourly=` to `&current=` parameters; reduces request weight dramatically |
| Blurry canvas on Retina discovered late | LOW | Add `devicePixelRatio` scaling; 30-minute fix with no architectural changes |
| Mobile freeze at 5000 particles | MEDIUM | Add device capability detection and dynamic particle scaling; requires animation loop refactor |
| GitHub Pages CORS issues with a different API | HIGH | Either switch to Open-Meteo (already CORS-enabled and keyless), or migrate hosting to Netlify/CF Pages |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Wind direction circular interpolation | Phase 1 — vector field construction | Unit test: interpolate between 350° and 10° — result must pass through 0°, not 180° |
| Canvas gray remnants | Phase 1 — animation loop setup | Visual test: run Chrome for 10 min, verify canvas stays clean |
| WebGL context loss | Phase 1 — renderer initialization | Manual test: use Android Chrome "kill process" or iOS home button, return to page |
| Retina/HiDPI blurriness | Phase 1 — canvas setup | Visual test: open on MacBook or iPhone, verify particle dots are crisp |
| Fixed particle count mobile freeze | Phase 1 — particle system | Test on real Android/iOS device; target 30+ FPS |
| Open-Meteo request weight | Phase 2 — API integration design | Confirm `&current=` usage in fetch code; verify Network tab shows single batched request |
| Batch vs serial fetching | Phase 2 — API integration | Check Network tab waterfall: all grid point requests must be parallel |
| GitHub Pages constraints | Phase 3 — deployment | Verify production URL can reach Open-Meteo API; no proxy, no server logic |
| No loading state | Phase 1/2 — first render | Test on throttled network (Chrome DevTools "Slow 3G") |
| Stale data after phone sleep | Phase 2 — data refresh cycle | Leave tab open for 1 hour, verify refresh fires and timestamp updates |

---

## Sources

- [How I built a wind map with WebGL — Vladimir Agafonkin (Mapbox)](https://blog.mapbox.com/how-i-built-a-wind-map-with-webgl-b63022b5537f) — particle encoding, GPU state textures, interpolation approach
- [mapbox/webgl-wind GitHub](https://github.com/mapbox/webgl-wind) — reference implementation
- [WebGL Handling Context Lost — Khronos Wiki](https://www.khronos.org/webgl/wiki/HandlingContextLost) — authoritative context recovery docs
- [Improving HTML5 Canvas Performance — web.dev](https://web.dev/canvas-performance/) — official canvas optimization guidance
- [Canvas gray remnants / alpha blending — RectangleWorld](http://rectangleworld.com/blog/archives/871) — documents the permanent gray remnant bug
- [Open-Meteo Pricing / Rate Limits](https://open-meteo.com/en/pricing) — confirmed free tier limits: 600/min, 5k/hour, 10k/day
- [Open-Meteo Multi-Location API](https://openmeteo.substack.com/p/weather-data-for-multiple-locations) — batch syntax, 1000 location limit, weight formula
- [Open-Meteo rate limit issues #438, #439, #485 — GitHub](https://github.com/open-meteo/open-meteo/issues/438) — real-world 429 error reports
- [High DPI Canvas — web.dev](https://web.dev/articles/canvas-hidipi) — devicePixelRatio fix
- [Wind direction interpolation wraparound — EnergyPlus Issue #5682](https://github.com/NREL/EnergyPlus/issues/5682) — circular interpolation bug confirmed in production
- [GitHub Pages CORS header limitations — community discussion](https://github.com/orgs/community/discussions/157852) — confirms no custom header support
- [When browsers throttle requestAnimationFrame — motion.dev](https://motion.dev/blog/when-browsers-throttle-requestanimationframe) — iOS low-power mode throttling
- [Efficient WebGL particle systems — WebGL Fundamentals](https://webglfundamentals.org/webgl/lessons/webgl-qna-efficient-particle-system-in-javascript---webgl-.html)

---
*Pitfalls research for: real-time wind particle visualization (Canvas/WebGL + Open-Meteo + GitHub Pages)*
*Researched: 2026-03-14*
