import { describe, it, expect } from 'vitest';
import { PerformanceAdapter } from '../../src/utils/performance';

describe('PerformanceAdapter', () => {
  it('averageMs returns rolling average over last N frames', () => {
    const adapter = new PerformanceAdapter(3, 16.67);
    adapter.record(10);
    adapter.record(20);
    adapter.record(30);
    // Rolling window of 3: (10 + 20 + 30) / 3 = 20
    expect(adapter.averageMs).toBeCloseTo(20, 1);
  });

  it('rolling window discards oldest entry when full', () => {
    const adapter = new PerformanceAdapter(3, 16.67);
    adapter.record(10);
    adapter.record(20);
    adapter.record(30);
    adapter.record(40); // pushes out 10
    // Now: (20 + 30 + 40) / 3 = 30
    expect(adapter.averageMs).toBeCloseTo(30, 1);
  });

  it('averageMs returns 0 when no frames recorded', () => {
    const adapter = new PerformanceAdapter(30, 16.67);
    expect(adapter.averageMs).toBe(0);
  });

  it('adjustment returns 0.8 when averageMs > target * 1.3 (reduce particles)', () => {
    const adapter = new PerformanceAdapter(3, 16.67);
    // target * 1.3 = 21.67 — so record values above this
    adapter.record(25);
    adapter.record(25);
    adapter.record(25);
    expect(adapter.adjustment).toBe(0.8);
  });

  it('adjustment returns 1.2 when averageMs < target * 0.7 (add particles)', () => {
    const adapter = new PerformanceAdapter(3, 16.67);
    // target * 0.7 = 11.67 — so record values below this
    adapter.record(8);
    adapter.record(8);
    adapter.record(8);
    expect(adapter.adjustment).toBe(1.2);
  });

  it('adjustment returns 1.0 when averageMs is within budget', () => {
    const adapter = new PerformanceAdapter(3, 16.67);
    // Within budget: between 11.67 and 21.67
    adapter.record(16);
    adapter.record(17);
    adapter.record(16);
    expect(adapter.adjustment).toBe(1.0);
  });

  it('getRecommendedCount returns baseCount * adjustment', () => {
    const adapter = new PerformanceAdapter(3, 16.67);
    // No frames: adjustment = 1.0, so returns baseCount clamped
    expect(adapter.getRecommendedCount(1000)).toBe(1000);
  });

  it('getRecommendedCount clamps to minimum 200', () => {
    const adapter = new PerformanceAdapter(3, 16.67);
    // Force adjustment to 0.8 repeatedly to reduce below 200
    for (let i = 0; i < 10; i++) adapter.record(25);
    // Even with 0.8 factor, minimum is 200
    expect(adapter.getRecommendedCount(200)).toBeGreaterThanOrEqual(200);
  });

  it('getRecommendedCount clamps to maximum 5000', () => {
    const adapter = new PerformanceAdapter(3, 16.67);
    for (let i = 0; i < 10; i++) adapter.record(5);
    // Even with 1.2 factor, maximum is 5000
    expect(adapter.getRecommendedCount(5000)).toBeLessThanOrEqual(5000);
  });
});
