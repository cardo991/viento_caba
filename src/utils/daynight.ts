/**
 * Day/night calculation for Buenos Aires.
 *
 * Returns a "night factor" from 0 (full day) to 1 (full night),
 * with smooth transitions at dawn and dusk.
 *
 * Uses approximate sunrise/sunset for Buenos Aires:
 * Sunrise ~6:30, Sunset ~19:00 (varies by season, simplified here)
 */
export function getNightFactor(): number {
  // Get current hour in Buenos Aires (UTC-3)
  const now = new Date();
  const utcH = now.getUTCHours() + now.getUTCMinutes() / 60;
  const baH = ((utcH - 3) + 24) % 24;

  // Dawn transition: 5:30 - 7:00
  if (baH >= 5.5 && baH < 7) {
    return 1 - (baH - 5.5) / 1.5; // 1 → 0
  }
  // Full day: 7:00 - 18:00
  if (baH >= 7 && baH < 18) {
    return 0;
  }
  // Dusk transition: 18:00 - 19:30
  if (baH >= 18 && baH < 19.5) {
    return (baH - 18) / 1.5; // 0 → 1
  }
  // Night
  return 1;
}

export type TimeOfDay = 'day' | 'dawn' | 'dusk' | 'night';

export function getTimeOfDay(): TimeOfDay {
  const f = getNightFactor();
  if (f === 0) return 'day';
  if (f === 1) return 'night';

  const now = new Date();
  const utcH = now.getUTCHours() + now.getUTCMinutes() / 60;
  const baH = ((utcH - 3) + 24) % 24;
  return baH < 12 ? 'dawn' : 'dusk';
}
