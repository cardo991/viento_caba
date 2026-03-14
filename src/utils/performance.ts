/**
 * PerformanceAdapter — measures rolling average frame time and recommends
 * particle count adjustments to maintain target frame rate.
 */
export class PerformanceAdapter {
  private readonly windowSize: number;
  private readonly targetMs: number;
  private readonly buffer: number[] = [];
  private bufferSum = 0;

  /**
   * @param windowSize Number of frames in the rolling average (default 30)
   * @param targetMs   Target frame time in ms (default 16.67 = 60fps)
   */
  constructor(windowSize = 30, targetMs = 16.67) {
    this.windowSize = windowSize;
    this.targetMs = targetMs;
  }

  /** Record a frame delta (ms). Maintains a fixed-size rolling buffer. */
  record(delta: number): void {
    if (this.buffer.length >= this.windowSize) {
      this.bufferSum -= this.buffer.shift()!;
    }
    this.buffer.push(delta);
    this.bufferSum += delta;
  }

  /** Rolling average frame time in ms. Returns 0 if no data recorded yet. */
  get averageMs(): number {
    if (this.buffer.length === 0) return 0;
    return this.bufferSum / this.buffer.length;
  }

  /**
   * Recommended scaling factor for particle count:
   * - 0.8 when performance is too slow (avg > target * 1.3)
   * - 1.2 when performance is well under budget (avg < target * 0.7)
   * - 1.0 when within acceptable range
   */
  get adjustment(): number {
    const avg = this.averageMs;
    if (avg === 0) return 1.0;
    if (avg > this.targetMs * 1.3) return 0.8;
    if (avg < this.targetMs * 0.7) return 1.2;
    return 1.0;
  }

  /**
   * Apply the current adjustment factor to a base count, clamping between
   * MIN_PARTICLES and MAX_PARTICLES.
   */
  getRecommendedCount(baseCount: number): number {
    const MIN = 200;
    const MAX = 5000;
    const recommended = Math.round(baseCount * this.adjustment);
    return Math.min(MAX, Math.max(MIN, recommended));
  }
}
