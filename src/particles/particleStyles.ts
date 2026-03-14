import type { Particle, ParticleStyle } from '../types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Compute the movement angle from the tail of the history array.
 * Returns 0 if there are fewer than 2 points.
 */
function velocityAngle(particle: Particle): number {
  const h = particle.history;
  if (h.length < 2) return 0;
  const prev = h[h.length - 2];
  const last = h[h.length - 1];
  return Math.atan2(last.y - prev.y, last.x - prev.x);
}

/**
 * Alpha that fades from opaque at birth to 0.3 at end of life.
 */
function ageAlpha(particle: Particle): number {
  const ratio = particle.maxAge > 0 ? particle.age / particle.maxAge : 0;
  return 1 - ratio * 0.7;
}

// ---------------------------------------------------------------------------
// Style implementations
// ---------------------------------------------------------------------------

/**
 * drawPoint — small filled circle.
 */
export function drawPoint(ctx: CanvasRenderingContext2D, particle: Particle): void {
  ctx.globalAlpha = ageAlpha(particle);
  ctx.beginPath();
  ctx.arc(particle.x, particle.y, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * drawHexagon — 6-sided polygon oriented toward the particle velocity.
 */
export function drawHexagon(ctx: CanvasRenderingContext2D, particle: Particle): void {
  const angle = velocityAngle(particle);
  const radius = 2.5;

  ctx.globalAlpha = ageAlpha(particle);
  ctx.save();
  ctx.translate(particle.x, particle.y);
  ctx.rotate(angle);

  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const px = radius * Math.cos(a);
    const py = radius * Math.sin(a);
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fill();

  ctx.restore();
  ctx.globalAlpha = 1;
}

/**
 * drawRibbon — smooth bezier curve through history points.
 * Falls back to drawPoint when fewer than 2 history points are available.
 */
export function drawRibbon(ctx: CanvasRenderingContext2D, particle: Particle): void {
  const h = particle.history;
  if (h.length < 2) {
    drawPoint(ctx, particle);
    return;
  }

  ctx.globalAlpha = ageAlpha(particle);

  // Build a path from oldest to newest history point using quadratic bezier
  // through midpoints (standard smooth-path technique).
  const points = [...h, { x: particle.x, y: particle.y }];

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
  }

  // Finish to the last point
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);

  // Taper: head = 2px, tail = 0.5px — use constant for single-path stroke
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.lineWidth = 1; // reset
  ctx.globalAlpha = 1;
}

/**
 * drawOrganic — teardrop shape oriented toward velocity.
 * Size and elongation scale with particle speed.
 */
export function drawOrganic(ctx: CanvasRenderingContext2D, particle: Particle): void {
  const angle = velocityAngle(particle);
  const speed = particle.speed;
  const elongation = 4 + Math.min(speed * 2, 6); // 4-10px tail length
  const headRadius = 1.8;

  ctx.globalAlpha = ageAlpha(particle);
  ctx.save();
  ctx.translate(particle.x, particle.y);
  ctx.rotate(angle);

  ctx.beginPath();
  // Head: small arc at origin
  ctx.arc(0, 0, headRadius, -Math.PI / 2, Math.PI / 2);
  // Right bezier curve tapering to tail point
  ctx.bezierCurveTo(
    headRadius,          elongation * 0.4,
    headRadius * 0.3,   elongation,
    0,                  elongation,
  );
  // Left bezier curve back to top of head
  ctx.bezierCurveTo(
    -headRadius * 0.3,  elongation,
    -headRadius,        elongation * 0.4,
    -headRadius,        0,
  );
  ctx.closePath();
  ctx.fill();

  ctx.restore();
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// Dispatcher
// ---------------------------------------------------------------------------

/**
 * drawParticle — dispatch to the correct style function.
 *
 * The caller should set ctx.fillStyle and ctx.strokeStyle before calling this.
 * Sane defaults are provided here if the caller does not.
 */
export function drawParticle(
  ctx: CanvasRenderingContext2D,
  particle: Particle,
  style: ParticleStyle,
): void {
  // Ensure sane colour defaults (Renderer will override these each frame)
  if (!ctx.fillStyle || ctx.fillStyle === '#000000') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  }
  if (!ctx.strokeStyle || ctx.strokeStyle === '#000000') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  }

  switch (style) {
    case 'points':
      drawPoint(ctx, particle);
      break;
    case 'hexagons':
      drawHexagon(ctx, particle);
      break;
    case 'ribbons':
      drawRibbon(ctx, particle);
      break;
    case 'organic':
      drawOrganic(ctx, particle);
      break;
    default:
      drawPoint(ctx, particle);
      break;
  }
}
