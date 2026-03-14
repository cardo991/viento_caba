import { describe, it, expect } from 'vitest';
import { bilinearInterpolate } from '../../src/wind/interpolate';
import type { UVVector } from '../../src/types';

describe('bilinearInterpolate', () => {
  // 2x2 grid: row-major, grid[row][col]
  // (0,0)={u:0, v:0}  (1,0)={u:4, v:8}
  // (0,1)={u:2, v:4}  (1,1)={u:6, v:12}
  const grid: UVVector[][] = [
    [{ u: 0, v: 0 }, { u: 4, v: 8 }],
    [{ u: 2, v: 4 }, { u: 6, v: 12 }],
  ];

  it('returns exact value at top-left corner (0,0)', () => {
    const result = bilinearInterpolate(grid, 0, 0);
    expect(result.u).toBeCloseTo(0);
    expect(result.v).toBeCloseTo(0);
  });

  it('returns exact value at top-right corner (1,0)', () => {
    const result = bilinearInterpolate(grid, 1, 0);
    expect(result.u).toBeCloseTo(4);
    expect(result.v).toBeCloseTo(8);
  });

  it('returns exact value at bottom-left corner (0,1)', () => {
    const result = bilinearInterpolate(grid, 0, 1);
    expect(result.u).toBeCloseTo(2);
    expect(result.v).toBeCloseTo(4);
  });

  it('returns exact value at bottom-right corner (1,1)', () => {
    const result = bilinearInterpolate(grid, 1, 1);
    expect(result.u).toBeCloseTo(6);
    expect(result.v).toBeCloseTo(12);
  });

  it('returns average of all four corners at center (0.5, 0.5)', () => {
    // Average U: (0 + 4 + 2 + 6) / 4 = 3
    // Average V: (0 + 8 + 4 + 12) / 4 = 6
    const result = bilinearInterpolate(grid, 0.5, 0.5);
    expect(result.u).toBeCloseTo(3);
    expect(result.v).toBeCloseTo(6);
  });

  it('clamps out-of-range coordinates (negative fx)', () => {
    const result = bilinearInterpolate(grid, -1, 0);
    expect(result.u).toBeCloseTo(0);
    expect(result.v).toBeCloseTo(0);
  });

  it('clamps out-of-range coordinates (fx exceeds grid width)', () => {
    const result = bilinearInterpolate(grid, 5, 0);
    expect(result.u).toBeCloseTo(4);
    expect(result.v).toBeCloseTo(8);
  });

  it('clamps out-of-range coordinates (negative fy)', () => {
    const result = bilinearInterpolate(grid, 0, -1);
    expect(result.u).toBeCloseTo(0);
    expect(result.v).toBeCloseTo(0);
  });

  it('clamps out-of-range coordinates (fy exceeds grid height)', () => {
    const result = bilinearInterpolate(grid, 0, 5);
    expect(result.u).toBeCloseTo(2);
    expect(result.v).toBeCloseTo(4);
  });

  it('produces correct weighted blend at asymmetric position (0.25, 0.75)', () => {
    // fx=0.25, fy=0.75
    // top row: lerp(0, 4, 0.25) = 1;  bottom row: lerp(2, 6, 0.25) = 3
    // final U: lerp(1, 3, 0.75) = 2.5
    // top row V: lerp(0, 8, 0.25) = 2; bottom row V: lerp(4, 12, 0.25) = 6
    // final V: lerp(2, 6, 0.75) = 5
    const result = bilinearInterpolate(grid, 0.25, 0.75);
    expect(result.u).toBeCloseTo(2.5);
    expect(result.v).toBeCloseTo(5);
  });
});
