import type { Particle } from '../types';
import type { WindField } from '../wind/WindField';

const MAX_HISTORY = 12;
const MIN_HISTORY = 8;

/**
 * ParticleSystem — manages a pool of particles that flow through a wind field.
 *
 * Each frame, particles are advanced by the wind field's UV vector scaled by
 * the particle's speed and the elapsed delta time. Particles that exceed their
 * maxAge or leave the canvas bounds are respawned at random positions.
 */
export class ParticleSystem {
  private particles: Particle[] = [];
  private width: number;
  private height: number;

  constructor(initialCount: number, width: number, height: number) {
    this.width = width;
    this.height = height;
    for (let i = 0; i < initialCount; i++) {
      this.particles.push(this.spawn());
    }
  }

  /**
   * Create a new particle at a random canvas position with a random age offset
   * (so particles don't all expire at the same time).
   */
  private spawn(): Particle {
    const maxAge = 150 + Math.random() * 150; // 150–300 frames
    return {
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      age: Math.random() * maxAge, // stagger initial ages
      maxAge,
      speed: 0.5 + Math.random() * 1.0, // 0.5–1.5
      history: [],
    };
  }

  /**
   * Respawn a particle in-place (preserves object reference in the array).
   */
  private respawn(p: Particle): void {
    const maxAge = 150 + Math.random() * 150;
    p.x = Math.random() * this.width;
    p.y = Math.random() * this.height;
    p.age = 0;
    p.maxAge = maxAge;
    p.speed = 0.5 + Math.random() * 1.0;
    p.history = [];
  }

  /**
   * Advance all particles one frame.
   *
   * Movement formula:  dx = u * speed * delta * 0.06
   *                    dy = v * speed * delta * 0.06
   *
   * The 0.06 scale factor was tuned for visual feel (roughly 3-4 px/frame at
   * 60fps for a unit wind vector and speed = 1).
   */
  update(delta: number, windField: WindField, width: number, height: number): void {
    for (const p of this.particles) {
      const uv = windField.sample(p.x, p.y, width, height);

      // Record position before advancing for trail history
      if (p.history.length >= MAX_HISTORY) {
        p.history.shift();
      }
      p.history.push({ x: p.x, y: p.y });

      // Advance position
      p.x += uv.u * p.speed * delta * 0.06;
      p.y += uv.v * p.speed * delta * 0.06;
      p.age += 1;

      // Respawn if aged out or out of bounds
      if (
        p.age > p.maxAge ||
        p.x < 0 ||
        p.x >= width ||
        p.y < 0 ||
        p.y >= height
      ) {
        this.respawn(p);
      }
    }
  }

  /** Add or remove particles to reach the target count. */
  setCount(count: number): void {
    while (this.particles.length < count) {
      this.particles.push(this.spawn());
    }
    if (this.particles.length > count) {
      this.particles.splice(count);
    }
  }

  /** Read-only view of the particle pool. */
  getParticles(): readonly Particle[] {
    return this.particles;
  }

  /** Update canvas dimensions and respawn any particles that are now out of bounds. */
  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    for (const p of this.particles) {
      if (p.x < 0 || p.x >= width || p.y < 0 || p.y >= height) {
        this.respawn(p);
      }
    }
  }
}
