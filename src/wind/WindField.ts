import { createNoise2D } from 'simplex-noise';
import { bilinearInterpolate } from './interpolate';
import type { UVVector } from '../types';

/**
 * Synthetic wind field backed by simplex noise.
 *
 * Generates a UV vector grid using two independent noise instances —
 * one for the U (east/west) component and one for the V (north/south)
 * component — to prevent correlated 45° diagonal flow (Pitfall 6).
 *
 * Particles call sample(x, y, width, height) to get a smooth, spatially-
 * coherent wind vector at any pixel coordinate via bilinear interpolation.
 */
export class WindField {
  private readonly cols: number;
  private readonly rows: number;
  private grid: UVVector[][];

  // Two separate noise instances ensure U and V are decorrelated
  private readonly noiseU = createNoise2D();
  private readonly noiseV = createNoise2D();

  private static readonly SCALE = 0.05;

  constructor(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
    this.grid = [];
    this.generate();
  }

  /**
   * (Re)generate the UV grid from simplex noise.
   * Pass a time value to evolve the field over time.
   */
  generate(time = 0): void {
    const { cols, rows } = this;
    const scale = WindField.SCALE;
    const t = time * 0.001;

    this.grid = Array.from({ length: rows }, (_, row) =>
      Array.from({ length: cols }, (_, col) => ({
        u: this.noiseU(col * scale, row * scale + t),
        // Offset V coordinates by 100 for additional decorrelation
        v: this.noiseV(col * scale + 100, row * scale + 100 + t),
      })),
    );
  }

  /**
   * Sample the wind field at a pixel coordinate.
   * Maps (x, y) in canvas space to a fractional grid coordinate,
   * then returns a bilinearly interpolated UVVector.
   */
  sample(x: number, y: number, width: number, height: number): UVVector {
    const fx = (x / width) * (this.cols - 1);
    const fy = (y / height) * (this.rows - 1);
    return bilinearInterpolate(this.grid, fx, fy);
  }

  getCols(): number {
    return this.cols;
  }

  getRows(): number {
    return this.rows;
  }
}
