import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ParticleSystem } from '../../src/particles/ParticleSystem';
import { WindField } from '../../src/wind/WindField';

describe('ParticleSystem', () => {
  const WIDTH = 800;
  const HEIGHT = 600;

  let windField: WindField;

  beforeEach(() => {
    windField = new WindField(10, 8);
    windField.generate(0);
  });

  it('initializes with the given particle count', () => {
    const system = new ParticleSystem(100, WIDTH, HEIGHT);
    expect(system.getParticles().length).toBe(100);
  });

  it('particles have positions within canvas bounds on creation', () => {
    const system = new ParticleSystem(200, WIDTH, HEIGHT);
    for (const p of system.getParticles()) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThan(WIDTH);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThan(HEIGHT);
    }
  });

  it('particles advance position by UV vector scaled by speed and delta', () => {
    // Use a mock wind field that always returns a fixed vector
    const mockField = {
      sample: vi.fn().mockReturnValue({ u: 1.0, v: 0.0 }),
    } as unknown as WindField;

    const system = new ParticleSystem(1, WIDTH, HEIGHT);
    const particlesBefore = system.getParticles().map((p) => ({ ...p }));
    const p0 = particlesBefore[0];

    system.update(16, mockField, WIDTH, HEIGHT);

    const particlesAfter = system.getParticles();
    const p1 = particlesAfter[0];

    // x should have moved: dx = u * speed * delta * 0.06 = 1.0 * speed * 16 * 0.06
    // We can only verify the sign and approximate range because speed is random
    const expectedDx = p0.speed * 16 * 0.06;
    expect(p1.x).toBeCloseTo(p0.x + expectedDx, 1);
    // y should not have changed (v = 0)
    expect(p1.y).toBeCloseTo(p0.y, 1);
  });

  it('particles accumulate history entries during update', () => {
    const system = new ParticleSystem(1, WIDTH, HEIGHT);
    system.update(16, windField, WIDTH, HEIGHT);

    const p = system.getParticles()[0];
    // History should have at least one entry after update
    expect(p.history.length).toBeGreaterThan(0);
  });

  it('particle history is capped at 12 entries', () => {
    const system = new ParticleSystem(1, WIDTH, HEIGHT);
    // Run many updates to fill history
    for (let i = 0; i < 50; i++) {
      system.update(16, windField, WIDTH, HEIGHT);
    }

    const p = system.getParticles()[0];
    expect(p.history.length).toBeLessThanOrEqual(12);
  });

  it('particles respawn at random position when age exceeds maxAge', () => {
    const system = new ParticleSystem(10, WIDTH, HEIGHT);

    // Force all particles to be at max age
    const particles = system.getParticles() as Array<{
      x: number;
      y: number;
      age: number;
      maxAge: number;
      speed: number;
      history: { x: number; y: number }[];
    }>;

    const originalPositions = particles.map((p) => ({ x: p.x, y: p.y }));

    for (const p of particles) {
      p.age = p.maxAge + 1;
    }

    system.update(16, windField, WIDTH, HEIGHT);

    // After respawn, at least some particles should be in new positions
    let respawnedCount = 0;
    for (let i = 0; i < particles.length; i++) {
      if (
        particles[i].age === 0 ||
        particles[i].x !== originalPositions[i].x ||
        particles[i].y !== originalPositions[i].y
      ) {
        respawnedCount++;
      }
    }
    expect(respawnedCount).toBeGreaterThan(0);
  });

  it('particles respawn when they leave canvas bounds', () => {
    const system = new ParticleSystem(1, WIDTH, HEIGHT);
    const particles = system.getParticles() as Array<{
      x: number;
      y: number;
      age: number;
      maxAge: number;
      speed: number;
      history: { x: number; y: number }[];
    }>;

    // Push particle out of bounds
    particles[0].x = WIDTH + 100;

    system.update(16, windField, WIDTH, HEIGHT);

    // Particle should have been respawned within bounds
    expect(particles[0].x).toBeGreaterThanOrEqual(0);
    expect(particles[0].x).toBeLessThan(WIDTH);
  });

  it('setCount() increases the particle pool', () => {
    const system = new ParticleSystem(100, WIDTH, HEIGHT);
    system.setCount(200);
    expect(system.getParticles().length).toBe(200);
  });

  it('setCount() decreases the particle pool', () => {
    const system = new ParticleSystem(100, WIDTH, HEIGHT);
    system.setCount(50);
    expect(system.getParticles().length).toBe(50);
  });

  it('resize() updates internal bounds', () => {
    const system = new ParticleSystem(50, WIDTH, HEIGHT);
    system.resize(1920, 1080);
    // After resize, subsequent updates use new bounds
    // We verify indirectly by checking a particle that was in old bounds
    // but might now be in bounds of new canvas
    expect(() => system.update(16, windField, 1920, 1080)).not.toThrow();
  });

  it('getParticles() returns readonly array', () => {
    const system = new ParticleSystem(10, WIDTH, HEIGHT);
    const particles = system.getParticles();
    expect(Array.isArray(particles)).toBe(true);
    expect(particles.length).toBe(10);
  });
});
