export interface UVVector {
  u: number;
  v: number;
}

export interface Particle {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  speed: number;
  history: { x: number; y: number }[];
}

export type ParticleStyle = 'points' | 'hexagons' | 'ribbons' | 'organic';
