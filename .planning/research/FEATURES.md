# Feature Research

**Domain:** Real-time wind visualization web app (city-scale, artistic/informational)
**Researched:** 2026-03-14
**Confidence:** HIGH (based on direct analysis of competitor products + technical documentation)

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Animated wind particles on canvas | Defining feature of the genre; hint.fm established this as the baseline in 2012 | HIGH | Particles must move in real direction/speed — not decorative. Velocity encodes meaning. |
| Real wind direction and speed fidelity | Users come specifically to see real conditions. Wrong data = broken trust | MEDIUM | Open-Meteo provides u/v wind components; must be bilinearly interpolated across grid |
| Auto-refreshing data | Weather is time-sensitive. Stale data defeats purpose | LOW | 15-min polling via Open-Meteo is appropriate; no websocket needed |
| Geographic coverage of the target area | App must cover CABA + GBA completely with no visible holes in particle flow | MEDIUM | Grid of ~6x6 to 8x8 sample points across ~60km span; bilinear interpolation fills gaps |
| Minimal wind info overlay | Users want to know the number — speed (km/h) and cardinal direction at minimum | LOW | A small HUD element; not a full weather panel |
| Responsive layout | Users open on mobile; broken layout on phone = product feels broken | MEDIUM | Canvas must scale to viewport; particle density should adapt to screen size |
| Smooth 60fps animation | Particle jitter or dropped frames reads as a broken product, not a slow network | HIGH | Canvas 2D viable for ~2,000 particles; WebGL needed beyond that. Target 60fps always. |
| Visible particle trails/fading | Without trails, particle animation looks like noise. Trails encode direction clearly | LOW | Achieved by drawing semi-transparent black rect over canvas each frame (alpha composite) |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but valued.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Weather-adaptive color palette | Competitors (Windy, VentuSky) use fixed color scales for speed. Changing the entire visual mood to match current conditions (soleado, nublado, lluvia, tormenta) is aesthetically distinctive | MEDIUM | Map 4-5 weather codes from Open-Meteo to palette presets; CSS custom properties or canvas globalAlpha tinting. No art assets needed — palette only. |
| Automatic day/night mode keyed to Buenos Aires solar time | Ambient awareness creates emotional resonance. The app "feels" like Buenos Aires at 2am vs noon. None of the competitors do this automatically based on local solar time | LOW | Use suncalc or a manual sunrise/sunset calculation for Buenos Aires lat/long; swap CSS variables or canvas background color. Transition at dusk/dawn via smooth interpolation. |
| Buenos Aires cultural specificity | Sudestada recognition — highlighting when the dominant SE wind is active. Locally meaningful label instead of generic "SE 45 km/h" | LOW | Threshold detection on wind direction + speed; display contextual label ("Sudestada") when conditions match |
| City-scale vector field (non-uniform) | Uniform wind over a 60km region looks fake. Showing natural variation across CABA vs GBA vs Río de la Plata waterfront is more truthful and visually organic | MEDIUM | Requires multi-point grid from Open-Meteo (batch requests for ~20-30 coords); bilinear interpolation of u/v components |
| Art-quality particle aesthetics | hint.fm's map is in MoMA. Earth.nullschool is widely cited as beautiful. Competitors (Windy, VentuSky) are utilitarian dashboards. A city-scale version with careful particle tuning (opacity, trail length, speed mapping, count) can be genuinely beautiful | HIGH | Requires iterative tuning of: particle count, min/max speed scaling, trail length, alpha decay, spawn distribution. This is design work, not engineering work. |
| Single-city focus with full-screen canvas | All major competitors show the whole world or whole country. A full-bleed canvas of just Buenos Aires creates intimacy and focus that global maps cannot | LOW | Design decision already made in PROJECT.md; implementation is just viewport sizing |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Full weather dashboard (humidity, pressure, UV, forecast) | Users familiar with weather apps expect all data | Destroys the minimalist aesthetic that is the product's identity. Competing on data completeness means losing to Windy/VentuSky. Scope creep risk is severe. | Show only wind speed + direction + temperature in a small corner HUD. Link to weather.com for full data if needed. |
| Multiple city support | Seems like natural growth | Breaks the identity of a Buenos Aires-specific experience. Requires multi-city routing, URL structure, data management. No competitive advantage vs global tools. | Keep single city. The constraint is the feature. |
| Elaborate weather effects (animated rain drops, lightning bolts, sun rays) | More immersive weather representation | High visual complexity conflicts with the "particles as wind" metaphor. Rain particles will visually compete with wind particles, creating confusion. Performance cost is significant. | Express weather through palette and background mood only. One visual language. |
| Time scrubbing / forecast mode | Users want to see future wind | Requires storing forecast data, timeline UI, scrubbing controls. Adds significant complexity with minimal payoff for a city-scale artistic visualization. | Show current conditions only. Refresh every 15 minutes. |
| User accounts / saved preferences | Personalization features | Requires backend infrastructure. GitHub Pages constraint prohibits server-side code. Breaks static deployment entirely. | Use localStorage for any user preferences (if any). No auth. |
| Overlaid base map (satellite/streets) | Users want geographic context | High-resolution base maps add HTTP payload (tiles), complicate canvas compositing, and reduce the stark beauty of particles-only rendering. hint.fm proved a bare map works. | Use a minimal SVG outline of CABA/GBA neighborhoods. One request, inline-able. |
| WebSocket real-time updates | Truly live wind data | Open-Meteo provides model data updated hourly at best. Polling every 15 minutes matches the data's actual refresh cadence. WebSocket overhead for no benefit. | setTimeout/setInterval polling every 15 minutes. |
| Click-on-map point data lookup | Competitors do it; seems obvious | Conflicts with the "look, don't click" experience of artistic wind visualizations. hint.fm and earth.nullschool work because they are passive experiences, not dashboards. | Display area-averaged conditions in the HUD. No click interaction needed. |

## Feature Dependencies

```
[Wind Particle Animation]
    └──requires──> [Vector Field Grid (multi-point)]
                       └──requires──> [Open-Meteo API Integration]
                                          └──requires──> [Grid Coordinate Definition (CABA + GBA)]

[Weather-Adaptive Color Palette]
    └──requires──> [Open-Meteo API Integration] (needs WMO weather code)
    └──enhances──> [Wind Particle Animation] (changes particle/background colors)

[Day/Night Mode]
    └──requires──> [Solar Time Calculation for Buenos Aires]
    └──enhances──> [Weather-Adaptive Color Palette] (night palette variants per weather)

[Auto-Refresh (15 min)]
    └──requires──> [Open-Meteo API Integration]
    └──enhances──> [Wind Particle Animation] (updates vector field)

[Wind Info HUD]
    └──requires──> [Open-Meteo API Integration]
    └──requires──> [Vector Field Grid] (for area-averaged display value)

[Sudestada Cultural Label]
    └──requires──> [Wind Info HUD]
    └──requires──> [Vector Field Grid]
```

### Dependency Notes

- **Vector field requires Open-Meteo first:** The particle animation is meaningless without real data. The API integration and grid definition must come before any visual work.
- **Color palette requires weather code:** Open-Meteo's `weathercode` (WMO code) or `weather_code` field drives palette selection. Must be fetched alongside wind data.
- **Day/night enhances palette:** The same palette can have a "day variant" and "night variant". This is additive — palette works without day/night, but day/night makes it significantly better.
- **HUD requires averaged grid data:** The HUD should show a representative value for the region, not a single point. This means the grid computation must already work.
- **Responsive layout conflicts with fixed particle count:** A fixed particle count looks sparse on a 4K monitor and slow on a 360px phone. Particle count must scale with canvas pixel area.

## MVP Definition

### Launch With (v1)

Minimum viable product — what's needed to validate the concept.

- [ ] Open-Meteo integration fetching u/v wind components for a grid of points over CABA/GBA — without this nothing works
- [ ] Bilinear interpolation of wind vector field from grid points — required for organic particle movement
- [ ] Canvas 2D particle animation with trail fading at smooth 60fps — the core visual experience
- [ ] Particle velocity mapped to real wind speed — the core value proposition per PROJECT.md
- [ ] Weather-adaptive background color palette (4-5 weather states) — the primary differentiator
- [ ] Automatic day/night mode based on Buenos Aires solar time — the secondary differentiator, LOW complexity, HIGH payoff
- [ ] Minimal HUD: wind speed (km/h), direction (cardinal + degrees), temperature — required to make the visualization legible
- [ ] Auto-refresh every 15 minutes — required for "real-time" claim
- [ ] Minimal SVG outline of Buenos Aires geography — gives spatial context without tile overhead

### Add After Validation (v1.x)

Features to add once core is working.

- [ ] Sudestada cultural label — add when v1 is deployed and the wind data pipeline is proven reliable
- [ ] Particle count tuning for different screen sizes — add after performance testing on actual devices
- [ ] Smooth palette transitions (animated interpolation between weather states) — add if abrupt transitions feel jarring in practice
- [ ] Dusk/dawn transition animation (gradual light/dark shift over ~30 min window) — currently spec'd as discrete; smooth version is a refinement

### Future Consideration (v2+)

Features to defer until product-market fit is established.

- [ ] WebGL rendering path — defer unless Canvas 2D proves insufficient for target particle count on low-end devices
- [ ] Additional weather data points in HUD (humidity, pressure) — only if users ask and the minimal aesthetic survives
- [ ] Accessibility mode (reduced motion, high-contrast palette) — important but not blocking v1

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Wind particle animation (Canvas 2D) | HIGH | HIGH | P1 |
| Open-Meteo multi-point grid integration | HIGH | MEDIUM | P1 |
| Bilinear vector field interpolation | HIGH | MEDIUM | P1 |
| Auto-refresh (15 min) | HIGH | LOW | P1 |
| Minimal wind/temp HUD | HIGH | LOW | P1 |
| Weather-adaptive color palette | HIGH | MEDIUM | P1 |
| Day/night mode (solar time) | HIGH | LOW | P1 |
| SVG geography outline | MEDIUM | LOW | P1 |
| Responsive canvas layout | MEDIUM | MEDIUM | P1 |
| Sudestada cultural label | MEDIUM | LOW | P2 |
| Smooth palette transitions | MEDIUM | MEDIUM | P2 |
| Dusk/dawn animation transition | MEDIUM | MEDIUM | P2 |
| WebGL rendering path | LOW | HIGH | P3 |
| Reduced motion accessibility | MEDIUM | LOW | P3 |

**Priority key:**
- P1: Must have for launch
- P2: Should have, add when possible
- P3: Nice to have, future consideration

## Competitor Feature Analysis

| Feature | earth.nullschool.net | Windy.com | VentuSky | hint.fm Wind Map | Our Approach |
|---------|----------------------|-----------|----------|-----------------|--------------|
| Particle rendering | WebGL, global scale, multi-altitude | WebGL particles + color ramp speed layers | Animated vector field + color layers | Canvas 2D, US-only, grayscale particles | Canvas 2D (sufficient for city scale); particles carry speed via velocity, not color |
| Geographic scope | Global | Global | Global | USA | CABA + GBA only — this is the differentiator |
| Weather theming | None — fixed dark map | Fixed color ramps per data type | Fixed color ramps | None — monochrome | Dynamic palette per weather state (4-5 presets) |
| Day/night mode | None | None | None | None | Automatic via Buenos Aires solar time |
| Data display HUD | Extensive (multi-layer, altitude, time) | Full weather dashboard | Full weather dashboard | None | Minimal: speed + direction + temp only |
| Click/hover interaction | Click for point data | Click for point forecast | Click for point forecast + sidebar | Hover shows animated legend | No interaction — passive experience |
| Base map | Vector globe | Tile map | Tile map | Minimal US outline | SVG outline of Buenos Aires |
| Mobile support | Responsive | Native app + responsive web | Native app + responsive web | Poor (old) | Responsive web only |
| Data source | GFS/ECMWF global models | ECMWF + GFS + regional models | ICON + GFS + regional | NOAA/GFS | Open-Meteo (free, no key, local resolution) |
| Refresh rate | 3-hour model updates | Near real-time radar | Near real-time radar | Hourly | 15-min polling (matches Open-Meteo update cadence) |
| Forecast / time scrubbing | Yes, full forecast timeline | Yes, full forecast | Yes, full forecast | No | No — current conditions only |

## Sources

- [earth.nullschool.net about page](https://earth.nullschool.net/about) — feature inventory, data layers, controls
- [hint.fm Wind Map](http://hint.fm/wind/) — original aesthetic reference, Canvas 2D implementation
- [Ventusky help page](https://www.ventusky.com/help) — UI/UX feature inventory
- [Windy.app live map features](https://windy.app/features/live-weather-map.html) — feature comparison
- [Mapbox WebGL Wind](https://blog.mapbox.com/how-i-built-a-wind-map-with-webgl-b63022b5537f) — technical particle rendering reference
- [Canvas vs WebGL performance benchmarks 2025](https://www.svggenie.com/blog/svg-vs-canvas-vs-webgl-performance-2025) — performance thresholds for Canvas 2D vs WebGL decision
- [Xweather MapsGL custom wind particles](https://www.xweather.com/docs/mapsgl/examples/custom-wind-particles) — particle configuration patterns
- Project constraint: GitHub Pages static hosting, Canvas/WebGL only, Open-Meteo API

---
*Feature research for: Real-time wind visualization web app — Vientos de Buenos Aires*
*Researched: 2026-03-14*
