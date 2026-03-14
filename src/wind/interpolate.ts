import type { UVVector } from '../types';

/**
 * Bilinear interpolation of UV vectors from a 2D grid.
 *
 * Interpolates U and V components independently — never interpolates
 * wind angles directly (avoids circular wraparound artifacts at 0°/360°).
 *
 * @param grid - Row-major 2D array: grid[row][col]
 * @param fx   - Fractional column index (clamped to valid range)
 * @param fy   - Fractional row index (clamped to valid range)
 */
export function bilinearInterpolate(grid: UVVector[][], fx: number, fy: number): UVVector {
  const rows = grid.length;
  const cols = grid[0].length;

  // Clamp to valid grid range
  const clampedFx = Math.max(0, Math.min(fx, cols - 1));
  const clampedFy = Math.max(0, Math.min(fy, rows - 1));

  const x0 = Math.floor(clampedFx);
  const x1 = Math.min(x0 + 1, cols - 1);
  const y0 = Math.floor(clampedFy);
  const y1 = Math.min(y0 + 1, rows - 1);

  const tx = clampedFx - x0;
  const ty = clampedFy - y0;

  const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

  const u = lerp(
    lerp(grid[y0][x0].u, grid[y0][x1].u, tx),
    lerp(grid[y1][x0].u, grid[y1][x1].u, tx),
    ty,
  );

  const v = lerp(
    lerp(grid[y0][x0].v, grid[y0][x1].v, tx),
    lerp(grid[y1][x0].v, grid[y1][x1].v, tx),
    ty,
  );

  return { u, v };
}
