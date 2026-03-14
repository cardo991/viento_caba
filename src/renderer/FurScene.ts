import { createNoise2D } from 'simplex-noise';

/**
 * FurScene — dense white strands on dark background, flowing with wind.
 *
 * Thousands of short line segments oriented along a noise-based wind field.
 * Each strand has its own position, length, opacity, and follows the flow.
 * Creates the "Wind of Boston" grass/fur aesthetic.
 */

interface Strand {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  speed: number;
  length: number;       // strand visual length
  opacity: number;
  historyX: number[];
  historyY: number[];
}

export class FurScene {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private dpr = 1;

  private strands: Strand[] = [];
  private readonly STRAND_COUNT = 2000;
  private readonly HISTORY_LENGTH = 4;

  private readonly noiseU = createNoise2D();
  private readonly noiseV = createNoise2D();

  private windAngle = 135;
  private windSpeed = 18;


  // Cached wind grid — avoids per-strand noise calls
  private readonly GRID_COLS = 40;
  private readonly GRID_ROWS = 25;
  private windGridU: Float32Array = new Float32Array(0);
  private windGridV: Float32Array = new Float32Array(0);
  private lastGridTime = -1;

  private rafId: number | null = null;
  private lastTime: number | null = null;
  private initialized = false;
  private readonly boundLoop: FrameRequestCallback;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.boundLoop = this.loop.bind(this);
    this.setup();
  }

  private setup(): void {
    this.dpr = Math.min(window.devicePixelRatio, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * this.dpr;
    this.canvas.height = this.height * this.dpr;
    this.canvas.style.width = this.width + 'px';
    this.canvas.style.height = this.height + 'px';
    this.ctx.scale(this.dpr, this.dpr);

    this.initStrands();

    window.addEventListener('resize', () => {
      this.dpr = Math.min(window.devicePixelRatio, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = this.width * this.dpr;
      this.canvas.height = this.height * this.dpr;
      this.canvas.style.width = this.width + 'px';
      this.canvas.style.height = this.height + 'px';
      this.ctx.scale(this.dpr, this.dpr);
      this.initialized = false;
    });
  }

  private initStrands(): void {
    this.strands = [];
    for (let i = 0; i < this.STRAND_COUNT; i++) {
      this.strands.push(this.createStrand());
    }
  }

  private createStrand(): Strand {
    const x = Math.random() * this.width;
    const y = Math.random() * this.height;
    return {
      x, y,
      age: Math.random() * 80,
      maxAge: 60 + Math.random() * 60,
      speed: 0.3 + Math.random() * 1.2,
      length: 3 + Math.random() * 12,
      opacity: 0.15 + Math.random() * 0.65,
      historyX: [x],
      historyY: [y],
    };
  }

  /** Rebuild the wind grid every ~200ms */
  private rebuildGrid(t: number): void {
    const interval = 200;
    if (t - this.lastGridTime < interval && this.windGridU.length > 0) return;
    this.lastGridTime = t;

    const cols = this.GRID_COLS;
    const rows = this.GRID_ROWS;
    const size = cols * rows;
    if (this.windGridU.length !== size) {
      this.windGridU = new Float32Array(size);
      this.windGridV = new Float32Array(size);
    }

    const scale = 0.003;
    const st = t * 0.0003;
    const rad = (this.windAngle * Math.PI) / 180;
    const baseU = Math.sin(rad) * this.windSpeed * 0.04;
    const baseV = -Math.cos(rad) * this.windSpeed * 0.04;
    const cellW = this.width / (cols - 1);
    const cellH = this.height / (rows - 1);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = c * cellW;
        const py = r * cellH;
        const idx = r * cols + c;
        this.windGridU[idx] = baseU + this.noiseU(px * scale, py * scale + st) * 0.8;
        this.windGridV[idx] = baseV + this.noiseV(px * scale + 50, py * scale + 50 + st) * 0.8;
      }
    }
  }

  /** Bilinear sample from cached grid — no noise calls */
  private sampleWind(x: number, y: number): { u: number; v: number } {
    const cols = this.GRID_COLS;
    const rows = this.GRID_ROWS;
    const fx = (x / this.width) * (cols - 1);
    const fy = (y / this.height) * (rows - 1);
    const c0 = Math.max(0, Math.min(cols - 2, fx | 0));
    const r0 = Math.max(0, Math.min(rows - 2, fy | 0));
    const dx = fx - c0;
    const dy = fy - r0;
    const i00 = r0 * cols + c0;
    const i10 = i00 + 1;
    const i01 = i00 + cols;
    const i11 = i01 + 1;
    return {
      u: (1 - dx) * (1 - dy) * this.windGridU[i00] + dx * (1 - dy) * this.windGridU[i10]
        + (1 - dx) * dy * this.windGridU[i01] + dx * dy * this.windGridU[i11],
      v: (1 - dx) * (1 - dy) * this.windGridV[i00] + dx * (1 - dy) * this.windGridV[i10]
        + (1 - dx) * dy * this.windGridV[i01] + dx * dy * this.windGridV[i11],
    };
  }

  setWind(angleDeg: number, speedKmh: number): void {
    this.windAngle = angleDeg;
    this.windSpeed = speedKmh;
  }

  private loop(timestamp: number): void {
    if (this.lastTime === null) this.lastTime = timestamp;
    const delta = Math.min(timestamp - this.lastTime, 50);
    this.lastTime = timestamp;

    const ctx = this.ctx;

    // First frame: solid black
    if (!this.initialized) {
      ctx.fillStyle = '#0a0a0f';
      ctx.fillRect(0, 0, this.width, this.height);
      this.initialized = true;
    }

    // Fade: semi-transparent dark overlay for trails
    ctx.fillStyle = 'rgba(10, 10, 15, 0.06)';
    ctx.fillRect(0, 0, this.width, this.height);

    const dt = delta * 0.06;

    // Rebuild wind grid (cached, only every ~200ms)
    this.rebuildGrid(timestamp);

    // Update strands + assign to opacity buckets
    const BUCKETS = 8;
    const buckets: Strand[][] = Array.from({ length: BUCKETS }, () => []);

    for (const s of this.strands) {
      const wind = this.sampleWind(s.x, s.y);

      s.x += wind.u * s.speed * dt;
      s.y += wind.v * s.speed * dt;
      s.age++;

      s.historyX.push(s.x);
      s.historyY.push(s.y);
      if (s.historyX.length > this.HISTORY_LENGTH) {
        s.historyX.shift();
        s.historyY.shift();
      }

      // Respawn
      if (s.age > s.maxAge || s.x < -20 || s.x > this.width + 20 ||
          s.y < -20 || s.y > this.height + 20) {
        const newS = this.createStrand();
        s.x = newS.x; s.y = newS.y;
        s.age = 0; s.maxAge = newS.maxAge;
        s.speed = newS.speed; s.length = newS.length;
        s.opacity = newS.opacity;
        s.historyX = [s.x]; s.historyY = [s.y];
        continue;
      }

      if (s.historyX.length < 2) continue;

      // Compute alpha
      const lifeRatio = s.age / s.maxAge;
      let alphaFade = 1;
      if (lifeRatio < 0.1) alphaFade = lifeRatio / 0.1;
      else if (lifeRatio > 0.7) alphaFade = (1 - lifeRatio) / 0.3;
      const alpha = s.opacity * alphaFade;

      // Bucket by alpha
      const bi = Math.min(BUCKETS - 1, Math.floor(alpha * BUCKETS));
      buckets[bi].push(s);
    }

    // Batch draw per bucket — one stroke call per bucket
    ctx.lineWidth = 0.8;
    for (let bi = 0; bi < BUCKETS; bi++) {
      const batch = buckets[bi];
      if (batch.length === 0) continue;

      const alpha = ((bi + 0.5) / BUCKETS).toFixed(2);
      ctx.strokeStyle = `rgba(230, 228, 225, ${alpha})`;
      ctx.beginPath();

      for (const s of batch) {
        ctx.moveTo(s.historyX[0], s.historyY[0]);
        for (let i = 1; i < s.historyX.length; i++) {
          ctx.lineTo(s.historyX[i], s.historyY[i]);
        }
      }

      ctx.stroke();
    }

    this.rafId = requestAnimationFrame(this.boundLoop);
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

  dispose(): void {
    this.stop();
  }
}
