import type { CanvasManager } from './Canvas';
import type { ParticleSystem } from '../particles/ParticleSystem';
import type { WindField } from '../wind/WindField';
import type { PerformanceAdapter } from '../utils/performance';
import type { ParticleStyle } from '../types';
import { drawParticle } from '../particles/particleStyles';

/**
 * Renderer — drives the rAF animation loop.
 *
 * Each frame:
 *   1. Measures delta time and records it in PerformanceAdapter.
 *   2. Evolves the wind field with the current timestamp.
 *   3. Every 60 frames, adjusts particle count based on frame budget.
 *   4. Updates all particles via ParticleSystem.
 *   5. Applies a semi-transparent fade overlay to produce organic trails.
 *   6. Draws each particle as a small white circle.
 *
 * Trail mechanism: rather than clearing the canvas each frame we overlay a
 * nearly-opaque fill with the background colour. Older paint layers are
 * progressively darkened toward the background, creating trails that fade
 * over approximately 1-2 seconds. See Plan 02 for the reasoning.
 */
export class Renderer {
  private readonly canvasManager: CanvasManager;
  private readonly particleSystem: ParticleSystem;
  private readonly windField: WindField;
  private readonly performanceAdapter: PerformanceAdapter;

  private rafId: number | null = null;
  private lastTimestamp: number | null = null;
  private frameCount = 0;
  private initialized = false;
  private currentStyle: ParticleStyle = 'points';

  // Bound reference so we can cancel it later
  private readonly boundLoop: FrameRequestCallback;

  constructor(
    canvasManager: CanvasManager,
    particleSystem: ParticleSystem,
    windField: WindField,
    performanceAdapter: PerformanceAdapter,
  ) {
    this.canvasManager = canvasManager;
    this.particleSystem = particleSystem;
    this.windField = windField;
    this.performanceAdapter = performanceAdapter;
    this.boundLoop = this.loop.bind(this);
  }

  /** Start the animation loop. */
  start(): void {
    if (this.rafId !== null) return; // already running
    this.rafId = requestAnimationFrame(this.boundLoop);
  }

  /** Update the active drawing style. Takes effect on the next animation frame. */
  setStyle(style: ParticleStyle): void {
    this.currentStyle = style;
  }

  /** Stop the animation loop. */
  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private loop(timestamp: number): void {
    // Compute delta — cap at 100ms to avoid huge jumps after tab switch
    const delta = this.lastTimestamp === null
      ? 16.67
      : Math.min(timestamp - this.lastTimestamp, 100);
    this.lastTimestamp = timestamp;

    const ctx = this.canvasManager.getContext();
    const width = this.canvasManager.getWidth();
    const height = this.canvasManager.getHeight();

    // --- First frame initialisation ---
    if (!this.initialized) {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, width, height);
      this.initialized = true;
    }

    // --- 1. Record frame time ---
    this.performanceAdapter.record(delta);

    // --- 2. Evolve wind field ---
    this.windField.generate(timestamp);

    // --- 3. Adaptive particle count (every 60 frames) ---
    this.frameCount++;
    if (this.frameCount % 60 === 0) {
      const current = this.particleSystem.getParticles().length;
      const recommended = this.performanceAdapter.getRecommendedCount(current);
      if (recommended !== current) {
        this.particleSystem.setCount(recommended);
      }
    }

    // --- 4. Update particles ---
    this.particleSystem.update(delta, this.windField, width, height);

    // --- 5. Semi-transparent fade overlay (trail effect) ---
    // Gradually darkens previous frame paint toward the background colour.
    // alpha=0.15 means each layer fades to ~85% of previous brightness;
    // trails become invisible after ~7-10 frames (≈0.12-0.17 s).
    ctx.fillStyle = 'rgba(10, 10, 26, 0.15)';
    ctx.fillRect(0, 0, width, height);

    // --- 6. Draw particles ---
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    for (const p of this.particleSystem.getParticles()) {
      drawParticle(ctx, p, this.currentStyle);
    }

    // Schedule next frame
    this.rafId = requestAnimationFrame(this.boundLoop);
  }
}
