import { describe, it, expect, vi, beforeEach } from 'vitest';
import { drawParticle, drawPoint, drawHexagon, drawRibbon, drawOrganic } from '../../src/particles/particleStyles';
import type { Particle } from '../../src/types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeParticle(overrides: Partial<Particle> = {}): Particle {
  return {
    x: 100,
    y: 150,
    age: 30,
    maxAge: 100,
    speed: 1.0,
    history: [
      { x: 98, y: 148 },
      { x: 96, y: 146 },
      { x: 94, y: 144 },
    ],
    ...overrides,
  };
}

function makeCtx() {
  // vitest-canvas-mock provides a full mock; we spy on key methods.
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  return ctx;
}

// ---------------------------------------------------------------------------
// drawParticle dispatch tests
// ---------------------------------------------------------------------------

describe('drawParticle', () => {
  it('does not throw for "points" style with a valid particle', () => {
    const ctx = makeCtx();
    const p = makeParticle();
    expect(() => drawParticle(ctx, p, 'points')).not.toThrow();
  });

  it('does not throw for "hexagons" style with a valid particle', () => {
    const ctx = makeCtx();
    const p = makeParticle();
    expect(() => drawParticle(ctx, p, 'hexagons')).not.toThrow();
  });

  it('does not throw for "ribbons" style with a valid particle', () => {
    const ctx = makeCtx();
    const p = makeParticle();
    expect(() => drawParticle(ctx, p, 'ribbons')).not.toThrow();
  });

  it('does not throw for "organic" style with a valid particle', () => {
    const ctx = makeCtx();
    const p = makeParticle();
    expect(() => drawParticle(ctx, p, 'organic')).not.toThrow();
  });

  it('does not throw for unknown style (defaults to point)', () => {
    const ctx = makeCtx();
    const p = makeParticle();
    expect(() => drawParticle(ctx, p, 'unknown' as never)).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// Edge-case resilience
// ---------------------------------------------------------------------------

describe('drawParticle edge cases', () => {
  it('does not throw when particle history is empty', () => {
    const ctx = makeCtx();
    const p = makeParticle({ history: [] });
    for (const style of ['points', 'hexagons', 'ribbons', 'organic'] as const) {
      expect(() => drawParticle(ctx, p, style)).not.toThrow();
    }
  });

  it('does not throw when age is 0 (brand-new particle)', () => {
    const ctx = makeCtx();
    const p = makeParticle({ age: 0, maxAge: 100 });
    for (const style of ['points', 'hexagons', 'ribbons', 'organic'] as const) {
      expect(() => drawParticle(ctx, p, style)).not.toThrow();
    }
  });

  it('does not throw when age equals maxAge (end of life)', () => {
    const ctx = makeCtx();
    const p = makeParticle({ age: 100, maxAge: 100 });
    for (const style of ['points', 'hexagons', 'ribbons', 'organic'] as const) {
      expect(() => drawParticle(ctx, p, style)).not.toThrow();
    }
  });

  it('does not throw when speed is 0', () => {
    const ctx = makeCtx();
    const p = makeParticle({ speed: 0 });
    for (const style of ['points', 'hexagons', 'ribbons', 'organic'] as const) {
      expect(() => drawParticle(ctx, p, style)).not.toThrow();
    }
  });

  it('does not throw when particle is at canvas edge (x=0, y=0)', () => {
    const ctx = makeCtx();
    const p = makeParticle({ x: 0, y: 0 });
    for (const style of ['points', 'hexagons', 'ribbons', 'organic'] as const) {
      expect(() => drawParticle(ctx, p, style)).not.toThrow();
    }
  });

  it('does not throw when history has exactly 1 point', () => {
    const ctx = makeCtx();
    const p = makeParticle({ history: [{ x: 99, y: 149 }] });
    expect(() => drawParticle(ctx, p, 'ribbons')).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// drawRibbon falls back to drawPoint when history < 2
// ---------------------------------------------------------------------------

describe('drawRibbon fallback', () => {
  it('falls back gracefully (no throw) when history is empty', () => {
    const ctx = makeCtx();
    const p = makeParticle({ history: [] });
    expect(() => drawRibbon(ctx, p)).not.toThrow();
  });

  it('falls back gracefully when history has exactly 1 point', () => {
    const ctx = makeCtx();
    const p = makeParticle({ history: [{ x: 99, y: 149 }] });
    expect(() => drawRibbon(ctx, p)).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// Each style calls distinct canvas primitives
// ---------------------------------------------------------------------------

describe('style dispatch differences', () => {
  it('drawPoint calls arc (circle primitive)', () => {
    const ctx = makeCtx();
    const arcSpy = vi.spyOn(ctx, 'arc');
    drawPoint(ctx, makeParticle());
    expect(arcSpy).toHaveBeenCalled();
  });

  it('drawHexagon calls lineTo (polygon primitive)', () => {
    const ctx = makeCtx();
    const lineSpy = vi.spyOn(ctx, 'lineTo');
    drawHexagon(ctx, makeParticle());
    expect(lineSpy).toHaveBeenCalled();
  });

  it('drawRibbon calls stroke (line primitive) when history >= 2', () => {
    const ctx = makeCtx();
    const strokeSpy = vi.spyOn(ctx, 'stroke');
    drawRibbon(ctx, makeParticle());
    expect(strokeSpy).toHaveBeenCalled();
  });

  it('drawOrganic calls bezierCurveTo (curve primitive)', () => {
    const ctx = makeCtx();
    const bezierSpy = vi.spyOn(ctx, 'bezierCurveTo');
    drawOrganic(ctx, makeParticle());
    expect(bezierSpy).toHaveBeenCalled();
  });
});
