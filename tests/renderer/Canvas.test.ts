import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CanvasManager } from '../../src/renderer/Canvas';

describe('CanvasManager', () => {
  let canvas: HTMLCanvasElement;
  let manager: CanvasManager;

  beforeEach(() => {
    canvas = document.createElement('canvas');
    // Mock canvas dimensions (CSS pixels)
    Object.defineProperty(canvas, 'offsetWidth', { value: 800, configurable: true });
    Object.defineProperty(canvas, 'offsetHeight', { value: 600, configurable: true });
    // jsdom sets getBoundingClientRect to return zeros by default
    canvas.getBoundingClientRect = vi.fn().mockReturnValue({
      width: 800,
      height: 600,
      top: 0,
      left: 0,
      bottom: 600,
      right: 800,
    });
    document.body.appendChild(canvas);
  });

  afterEach(() => {
    document.body.removeChild(canvas);
  });

  it('canvas.width equals Math.round(cssWidth * devicePixelRatio) after setup', () => {
    const dpr = window.devicePixelRatio || 1;
    manager = new CanvasManager(canvas);
    manager.setup();

    const expectedWidth = Math.round(800 * dpr);
    expect(canvas.width).toBe(expectedWidth);
  });

  it('canvas.height equals Math.round(cssHeight * devicePixelRatio) after setup', () => {
    const dpr = window.devicePixelRatio || 1;
    manager = new CanvasManager(canvas);
    manager.setup();

    const expectedHeight = Math.round(600 * dpr);
    expect(canvas.height).toBe(expectedHeight);
  });

  it('canvas.style.width and style.height reflect CSS pixel dimensions after setup', () => {
    manager = new CanvasManager(canvas);
    manager.setup();

    expect(canvas.style.width).toBe('800px');
    expect(canvas.style.height).toBe('600px');
  });

  it('getWidth() returns CSS pixel width', () => {
    manager = new CanvasManager(canvas);
    manager.setup();
    expect(manager.getWidth()).toBe(800);
  });

  it('getHeight() returns CSS pixel height', () => {
    manager = new CanvasManager(canvas);
    manager.setup();
    expect(manager.getHeight()).toBe(600);
  });

  it('getContext() returns a CanvasRenderingContext2D', () => {
    manager = new CanvasManager(canvas);
    const ctx = manager.setup();
    expect(ctx).toBeDefined();
    expect(manager.getContext()).toBe(ctx);
  });

  it('onResize calls callback when window resize event fires', async () => {
    manager = new CanvasManager(canvas);
    manager.setup();

    const callback = vi.fn();
    manager.onResize(callback);

    // Fire resize event
    window.dispatchEvent(new Event('resize'));

    // Wait for debounce
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(callback).toHaveBeenCalledTimes(1);
  });
});
