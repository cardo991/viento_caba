/**
 * CanvasManager — handles HiDPI canvas setup and debounced resize.
 *
 * On setup(), sizes canvas physical pixels to match the device pixel ratio
 * and applies a CSS transform so that drawing code works in CSS pixel space.
 */
export class CanvasManager {
  private readonly canvas: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private cssWidth = 0;
  private cssHeight = 0;
  private resizeTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  /**
   * Applies HiDPI scaling to the canvas and returns the rendering context.
   * Safe to call multiple times (e.g. on resize).
   */
  setup(): CanvasRenderingContext2D {
    const rect = this.canvas.getBoundingClientRect();
    this.cssWidth = rect.width || this.canvas.offsetWidth;
    this.cssHeight = rect.height || this.canvas.offsetHeight;

    const dpr = window.devicePixelRatio || 1;

    // Physical pixel dimensions
    this.canvas.width = Math.round(this.cssWidth * dpr);
    this.canvas.height = Math.round(this.cssHeight * dpr);

    // CSS pixel dimensions (so the element still occupies cssWidth × cssHeight)
    this.canvas.style.width = `${this.cssWidth}px`;
    this.canvas.style.height = `${this.cssHeight}px`;

    // Get (or reuse) the context and scale to DPR so all drawing uses CSS pixels
    if (!this.ctx) {
      const ctx = this.canvas.getContext('2d');
      if (!ctx) throw new Error('Could not get 2D rendering context');
      this.ctx = ctx;
    }

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    return this.ctx;
  }

  /**
   * Registers a debounced resize listener. The callback is invoked after
   * the window stops resizing, and the canvas is re-setup before the call.
   */
  onResize(callback: () => void): void {
    window.addEventListener('resize', () => {
      if (this.resizeTimer !== null) clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => {
        this.setup();
        callback();
      }, 150);
    });
  }

  /** CSS pixel width (not physical pixel width). */
  getWidth(): number {
    return this.cssWidth;
  }

  /** CSS pixel height (not physical pixel height). */
  getHeight(): number {
    return this.cssHeight;
  }

  getContext(): CanvasRenderingContext2D {
    return this.ctx;
  }
}
