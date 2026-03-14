import { describe, it, expect } from 'vitest';
import { WindField } from '../../src/wind/WindField';

describe('WindField', () => {
  const COLS = 20;
  const ROWS = 15;
  const WIDTH = 1920;
  const HEIGHT = 1080;

  it('sample() returns UVVector with u in [-1, 1]', () => {
    const field = new WindField(COLS, ROWS);
    const result = field.sample(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT);
    expect(result.u).toBeGreaterThanOrEqual(-1);
    expect(result.u).toBeLessThanOrEqual(1);
  });

  it('sample() returns UVVector with v in [-1, 1]', () => {
    const field = new WindField(COLS, ROWS);
    const result = field.sample(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT);
    expect(result.v).toBeGreaterThanOrEqual(-1);
    expect(result.v).toBeLessThanOrEqual(1);
  });

  it('sample() at different positions returns different values (field is not uniform)', () => {
    const field = new WindField(COLS, ROWS);
    const a = field.sample(10, 10, WIDTH, HEIGHT);
    const b = field.sample(WIDTH - 10, HEIGHT - 10, WIDTH, HEIGHT);
    // At least u or v must differ between two widely separated points
    const differ = Math.abs(a.u - b.u) > 0.001 || Math.abs(a.v - b.v) > 0.001;
    expect(differ).toBe(true);
  });

  it('generate() with different time values produces different grids', () => {
    const field = new WindField(COLS, ROWS);
    const before = field.sample(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT);
    field.generate(10000); // large time offset
    const after = field.sample(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT);
    const changed = Math.abs(before.u - after.u) > 0.001 || Math.abs(before.v - after.v) > 0.001;
    expect(changed).toBe(true);
  });

  it('U and V are not identical (decorrelation check)', () => {
    const field = new WindField(COLS, ROWS);
    // Sample multiple positions; at least some u !== v
    const positions = [
      [10, 10],
      [100, 200],
      [500, 400],
      [900, 600],
      [1500, 800],
    ];
    let decorrelated = false;
    for (const [x, y] of positions) {
      const { u, v } = field.sample(x, y, WIDTH, HEIGHT);
      if (Math.abs(u - v) > 0.01) {
        decorrelated = true;
        break;
      }
    }
    expect(decorrelated).toBe(true);
  });

  it('getCols() returns the column count passed to constructor', () => {
    const field = new WindField(COLS, ROWS);
    expect(field.getCols()).toBe(COLS);
  });

  it('getRows() returns the row count passed to constructor', () => {
    const field = new WindField(COLS, ROWS);
    expect(field.getRows()).toBe(ROWS);
  });
});
