import { createNoise2D } from 'simplex-noise';
import type { CanvasManager } from './Canvas';

/**
 * FabricRenderer — renders the wind field as a continuous cloth surface.
 *
 * Uses multiple octaves of simplex noise as a height map, computes surface
 * normals from finite differences, and applies directional lighting to
 * produce realistic fabric folds with highlights and shadows.
 *
 * The height map evolves slowly over time, driven by wind-like parameters,
 * creating the illusion of a white sheet rippling in the breeze.
 */
export class FabricRenderer {
  private readonly canvasManager: CanvasManager;
  private rafId: number | null = null;
  private readonly boundLoop: FrameRequestCallback;

  // Noise layers for multi-octave height map
  private readonly noise1 = createNoise2D();
  private readonly noise2 = createNoise2D();
  private readonly noise3 = createNoise2D();

  // Render at lower resolution for performance, then upscale
  private readonly RENDER_SCALE = 0.25;

  // Offscreen canvas for low-res rendering
  private offCanvas: HTMLCanvasElement | null = null;
  private offCtx: CanvasRenderingContext2D | null = null;

  constructor(canvasManager: CanvasManager) {
    this.canvasManager = canvasManager;
    this.boundLoop = this.loop.bind(this);
  }

  start(): void {
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame(this.boundLoop);
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private ensureOffscreen(w: number, h: number): void {
    const ow = Math.ceil(w * this.RENDER_SCALE);
    const oh = Math.ceil(h * this.RENDER_SCALE);
    if (this.offCanvas && this.offCanvas.width === ow && this.offCanvas.height === oh) return;
    this.offCanvas = document.createElement('canvas');
    this.offCanvas.width = ow;
    this.offCanvas.height = oh;
    this.offCtx = this.offCanvas.getContext('2d')!;
  }

  /**
   * Sample multi-octave height at a point.
   * Returns a value roughly in [-1, 1].
   */
  private sampleHeight(x: number, y: number, t: number): number {
    // Large folds
    const h1 = this.noise1(x * 0.008, y * 0.008 + t * 0.12) * 1.0;
    // Medium wrinkles
    const h2 = this.noise2(x * 0.025, y * 0.025 + t * 0.08) * 0.35;
    // Fine detail
    const h3 = this.noise3(x * 0.06, y * 0.06 + t * 0.05) * 0.15;
    return h1 + h2 + h3;
  }

  private loop(timestamp: number): void {
    const ctx = this.canvasManager.getContext();
    const width = this.canvasManager.getWidth();
    const height = this.canvasManager.getHeight();
    const t = timestamp * 0.001; // seconds

    const scale = this.RENDER_SCALE;
    const ow = Math.ceil(width * scale);
    const oh = Math.ceil(height * scale);

    this.ensureOffscreen(width, height);
    const offCtx = this.offCtx!;

    const imageData = offCtx.createImageData(ow, oh);
    const data = imageData.data;

    // Finite difference step for normal computation (in pixel coords of low-res)
    const eps = 1.5;

    // Light direction (from upper-left, slightly toward viewer)
    const lx = -0.4;
    const ly = -0.5;
    const lz = 0.75;
    const lLen = Math.sqrt(lx * lx + ly * ly + lz * lz);
    const lnx = lx / lLen;
    const lny = ly / lLen;
    const lnz = lz / lLen;

    for (let py = 0; py < oh; py++) {
      // Map to full-res coords for noise sampling
      const wy = py / scale;
      for (let px = 0; px < ow; px++) {
        const wx = px / scale;

        // Height at this point and neighbors
        const hc = this.sampleHeight(wx, wy, t);
        const hx = this.sampleHeight(wx + eps / scale, wy, t);
        const hy = this.sampleHeight(wx, wy + eps / scale, t);

        // Surface normal via finite differences
        const dhdx = (hx - hc) / eps;
        const dhdy = (hy - hc) / eps;
        // Normal = (-dhdx, -dhdy, 1) normalized
        const nLen = Math.sqrt(dhdx * dhdx + dhdy * dhdy + 1);
        const nx = -dhdx / nLen;
        const ny = -dhdy / nLen;
        const nz = 1 / nLen;

        // Diffuse lighting (Lambertian)
        const diffuse = Math.max(0, nx * lnx + ny * lny + nz * lnz);

        // Specular highlight (Blinn-Phong) for shiny fabric look
        // View direction: (0, 0, 1)
        const hx2 = lnx + 0;
        const hy2 = lny + 0;
        const hz2 = lnz + 1;
        const hLen = Math.sqrt(hx2 * hx2 + hy2 * hy2 + hz2 * hz2);
        const hnx = hx2 / hLen;
        const hny = hy2 / hLen;
        const hnz = hz2 / hLen;
        const specDot = Math.max(0, nx * hnx + ny * hny + nz * hnz);
        const specular = Math.pow(specDot, 40) * 0.6;

        // Combine: ambient + diffuse + specular
        const ambient = 0.55;
        let brightness = ambient + diffuse * 0.45 + specular;

        // Subtle depth shadows in deep folds
        if (hc < -0.3) {
          brightness *= 0.85 + 0.15 * ((hc + 1) / 0.7);
        }

        brightness = Math.min(1, Math.max(0, brightness));

        // Map to grayscale with slight warm tint
        const r = Math.round(brightness * 248 + (1 - brightness) * 60);
        const g = Math.round(brightness * 245 + (1 - brightness) * 58);
        const b = Math.round(brightness * 242 + (1 - brightness) * 62);

        const idx = (py * ow + px) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }

    offCtx.putImageData(imageData, 0, 0);

    // Upscale to full canvas with bilinear smoothing
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.offCanvas!, 0, 0, width, height);

    this.rafId = requestAnimationFrame(this.boundLoop);
  }
}
