# Vientos de Buenos Aires

## What This Is

Una visualización web interactiva que muestra los vientos de Buenos Aires en tiempo real, inspirada en "Winds of Boston". Partículas animadas sobre un canvas se mueven según datos reales de viento obtenidos de Open-Meteo, cubriendo CABA y el Gran Buenos Aires. El tema visual se adapta al clima actual y la hora del día.

## Core Value

Las partículas en pantalla representan fielmente la dirección y velocidad del viento real en Buenos Aires — si el viento sopla del sudeste a 30 km/h, eso es exactamente lo que se ve.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Visualización de partículas animadas en canvas/WebGL optimizada para rendimiento
- [ ] Grilla interpolada de múltiples puntos de medición de viento (campo vectorial)
- [ ] Datos de viento en tiempo real via API Open-Meteo (sin API key)
- [ ] Cobertura geográfica: CABA + Gran Buenos Aires
- [ ] Paleta de colores dinámica según clima actual (soleado, nublado, lluvioso, tormenta)
- [ ] Modo dark/light automático según hora del día en Buenos Aires (día=light, noche=dark, transiciones en atardecer/amanecer)
- [ ] Panel de información mínimo y discreto: velocidad/dirección del viento + temperatura
- [ ] Actualización automática de datos cada 15 minutos
- [ ] Sitio estático deployable en GitHub Pages

### Out of Scope

- Efectos visuales elaborados (gotas de lluvia, rayos, animaciones de sol) — solo paleta de colores por ahora
- Panel de datos completo (humedad, presión, pronóstico) — mantener minimalista
- Mobile app nativa — web responsive es suficiente
- Backend/servidor — todo client-side con llamadas directas a Open-Meteo
- Múltiples ciudades — enfoque exclusivo en Buenos Aires

## Context

- Open-Meteo ofrece API gratuita sin key con datos de viento por coordenadas, ideal para crear la grilla
- "Winds of Boston" (hint.fm/wind) y earth.nullschool.net son las referencias visuales principales
- Buenos Aires tiene vientos predominantes del sudeste (sudestada) que son culturalmente relevantes
- El área metropolitana (~60km de extensión) necesita múltiples puntos de medición para un campo vectorial interesante
- GitHub Pages solo soporta contenido estático — toda la lógica debe ser client-side

## Constraints

- **API**: Open-Meteo únicamente — gratuita, sin registro, sin rate limits agresivos
- **Deploy**: GitHub Pages — sitio 100% estático, sin server-side
- **Rendimiento**: Debe manejar miles de partículas simultáneas de forma fluida (60fps target)
- **Refresh**: Datos actualizados cada 15 minutos

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Open-Meteo sobre OpenWeatherMap | Gratuito sin API key, sin registro necesario | — Pending |
| Canvas/WebGL puro sin framework | Máximo rendimiento para animación de partículas | — Pending |
| Grilla interpolada sobre campo uniforme | Visualización más orgánica y fiel a la realidad | — Pending |
| Solo paleta de colores para clima | Mantener elegancia minimalista, evitar complejidad visual | — Pending |

---
*Last updated: 2026-03-14 after initialization*
