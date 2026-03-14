# Vientos de Buenos Aires

Visualización artística en tiempo real de los vientos de Buenos Aires. Los datos meteorológicos se obtienen de [Open-Meteo](https://open-meteo.com/) y se representan a través de texturas 3D interactivas que reaccionan a la dirección y velocidad del viento actual.

## Texturas

| Modo | Descripcion |
|------|-------------|
| **Seda** | Tela blanca 3D con pliegues suaves que se alinean con el viento. Paleta dia/noche automatica segun la hora en Buenos Aires. |
| **Peluche** | Miles de lineas blancas sobre fondo oscuro fluyendo con el viento, estilo Wind of Boston. |
| **Agua** | Superficie de agua con olas y reflejos que viajan en la direccion del viento real. |

## Datos en tiempo real

- Velocidad y direccion del viento (km/h, cardinal)
- Temperatura actual
- Condicion climatica (despejado, lluvia, tormenta, etc.)
- Deteccion de **Sudestada** cuando el viento viene del sudeste con fuerza
- Se actualiza cada 15 minutos via Open-Meteo (gratis, sin API key)

## Requisitos

- [Node.js](https://nodejs.org/) 18+
- npm

## Instalacion

```bash
git clone https://github.com/cardo991/viento_caba.git
cd viento_caba
npm install
```

## Ejecutar en desarrollo

```bash
npm run dev
```

Abrir http://localhost:5173 en el navegador.

## Build para produccion

```bash
npm run build
```

Los archivos quedan en `dist/`. Se puede servir con cualquier servidor estatico.

## Stack

- TypeScript
- Vite
- Three.js (texturas Seda y Agua)
- Canvas 2D (textura Peluche)
- simplex-noise
- Open-Meteo API

## Licencia

MIT
