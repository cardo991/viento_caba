import './style.css';
import { CanvasManager } from './renderer/Canvas';
import { WindField } from './wind/WindField';
import { PerformanceAdapter } from './utils/performance';
import { ParticleSystem } from './particles/ParticleSystem';
import { Renderer } from './renderer/Renderer';
import { StyleSelector } from './ui/StyleSelector';

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------

const canvasEl = document.getElementById('canvas') as HTMLCanvasElement | null;
if (!canvasEl) throw new Error('No #canvas element found in the DOM');

// 1. Canvas manager — HiDPI setup
const canvasManager = new CanvasManager(canvasEl);
canvasManager.setup();

const width = canvasManager.getWidth();
const height = canvasManager.getHeight();

// 2. Wind field — ~25px grid cell resolution on 1080p
//    40 cols × 25 rows gives one cell ≈ 27×27 px on a 1080×675 viewport
const COLS = 40;
const ROWS = 25;
const windField = new WindField(COLS, ROWS);
windField.generate(0);

// 3. Performance adapter — 30-frame rolling window, 60fps target
const performanceAdapter = new PerformanceAdapter(30, 16.67);

// 4. Particle system — 1000 initial particles
const particleSystem = new ParticleSystem(1000, width, height);

// 5. Renderer — wires everything together
const renderer = new Renderer(canvasManager, particleSystem, windField, performanceAdapter);

// 6. Style selector — bottom-right overlay, wired to Renderer
new StyleSelector(document.body, (style) => renderer.setStyle(style));

// 7. Resize handler — re-setup canvas and regenerate wind field if viewport changed significantly
canvasManager.onResize(() => {
  const newWidth = canvasManager.getWidth();
  const newHeight = canvasManager.getHeight();

  // Resize particle system to new bounds
  particleSystem.resize(newWidth, newHeight);

  // Re-generate wind field for new viewport proportions
  windField.generate(performance.now());
});

// 8. Start animation
renderer.start();
