# Requirements: Vientos de Buenos Aires

**Defined:** 2026-03-14
**Core Value:** Las partículas en pantalla representan fielmente la dirección y velocidad del viento real en Buenos Aires

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Rendering

- [x] **REND-01**: Canvas renderiza partículas animadas a 60fps con trail fading suave
- [x] **REND-02**: Campo vectorial usa interpolación bilineal de componentes U/V entre puntos de grilla
- [x] **REND-03**: Canvas se adapta al viewport con soporte HiDPI/Retina (devicePixelRatio)
- [x] **REND-04**: Cantidad de partículas se adapta dinámicamente según capacidad del dispositivo
- [x] **REND-05**: Usuario puede elegir entre múltiples formas de partículas (puntos, hexágonos, cortinas/ribbons, formas orgánicas que transmitan la sensación del viento)
- [x] **REND-06**: Selector de estilo de partículas accesible desde la UI

### Data Pipeline

- [ ] **DATA-01**: Datos de viento obtenidos de Open-Meteo via request batched para grilla de puntos sobre CABA + GBA
- [ ] **DATA-02**: Grilla de coordenadas cubre CABA y Gran Buenos Aires (~60km) sin huecos visibles en el flujo de partículas
- [ ] **DATA-03**: Datos se actualizan automáticamente cada 15 minutos
- [ ] **DATA-04**: Se obtienen componentes U/V del viento, weather code, y temperatura en cada request

### Visual Identity

- [ ] **VISL-01**: Paleta de colores de fondo y partículas cambia dinámicamente según clima actual (soleado, nublado, lluvioso, tormenta)
- [ ] **VISL-02**: Modo dark/light se ajusta automáticamente según hora del día en Buenos Aires (día=light, noche=dark, transición en atardecer/amanecer)
- [ ] **VISL-03**: Contorno SVG de Buenos Aires visible como referencia geográfica
- [ ] **VISL-04**: Panel de información mínimo y discreto mostrando velocidad del viento (km/h), dirección (cardinal), y temperatura actual

### Cultural

- [ ] **CULT-01**: Label "Sudestada" se muestra cuando se detecta viento del sudeste con velocidad significativa

### Deploy

- [ ] **DEPL-01**: Sitio estático deployable en GitHub Pages sin dependencias server-side

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### UX Polish

- **UX-01**: Overlay "Cargando viento..." durante primer fetch de datos
- **UX-02**: Indicador de datos obsoletos cuando data tiene >20 min
- **UX-03**: Transiciones suaves animadas entre cambios de paleta de clima
- **UX-04**: Transición gradual de dusk/dawn (~30 min window) en vez de cambio discreto

### Performance

- **PERF-01**: Path de rendering WebGL como alternativa si Canvas 2D no alcanza en dispositivos de gama baja
- **PERF-02**: Formas adicionales de partículas basadas en feedback de usuarios

### Accessibility

- **ACC-01**: Modo de movimiento reducido para usuarios con sensibilidad al movimiento
- **ACC-02**: Paleta de alto contraste alternativa

## Out of Scope

| Feature | Reason |
|---------|--------|
| Dashboard meteorológico completo (humedad, presión, UV, pronóstico) | Destruye la estética minimalista; no podemos competir con Windy/VentuSky en datos |
| Soporte para múltiples ciudades | Rompe la identidad Buenos Aires; sin ventaja vs herramientas globales |
| Efectos de lluvia, rayos, animaciones de sol | Conflicto visual con las partículas de viento; complejidad alta |
| Scrubbing de tiempo / modo pronóstico | Requiere almacenar datos forecast, UI de timeline; fuera de alcance v1 |
| Cuentas de usuario / preferencias guardadas | Requiere backend; incompatible con GitHub Pages estático |
| Mapa base con tiles (satélite/calles) | Aumenta carga HTTP, complica compositing del canvas, reduce estética |
| WebSocket para updates en tiempo real | Open-Meteo actualiza cada ~1h; polling cada 15 min es suficiente |
| Interacción click-on-map para datos puntuales | Conflicta con la experiencia pasiva/artística de la visualización |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| REND-01 | Phase 1 | Complete |
| REND-02 | Phase 1 | Complete |
| REND-03 | Phase 1 | Complete |
| REND-04 | Phase 1 | Complete |
| REND-05 | Phase 1 | Complete |
| REND-06 | Phase 1 | Complete |
| DATA-01 | Phase 2 | Pending |
| DATA-02 | Phase 2 | Pending |
| DATA-03 | Phase 2 | Pending |
| DATA-04 | Phase 2 | Pending |
| VISL-01 | Phase 3 | Pending |
| VISL-02 | Phase 3 | Pending |
| VISL-03 | Phase 3 | Pending |
| VISL-04 | Phase 2 | Pending |
| CULT-01 | Phase 3 | Pending |
| DEPL-01 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 16 total
- Mapped to phases: 16
- Unmapped: 0 ✓

---
*Requirements defined: 2026-03-14*
*Last updated: 2026-03-14 after roadmap creation*
