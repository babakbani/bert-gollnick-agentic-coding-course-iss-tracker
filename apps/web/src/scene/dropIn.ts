// Debris rains in from space and bounces into its orbits (F045). Pure maths, no three.js.

/** Everything is at rest this many seconds after the first piece started. */
export const DROP_SECONDS = 3;
const DROP_FROM = 1.5; // start this far above the orbit (Earth radius = 1)
const FALL_S = 0.8;
const BOUNCE = 0.5; // part of the speed kept at each bounce
const BOUNCES = 3;
const SPREAD_S = 0.8; // the last piece starts this long after the first

/** Height left, from 1 (start) to 0 (in its orbit), `t` seconds after a piece started falling. */
export function dropHeight(t: number): number {
  if (t <= 0) return 1;
  if (t < FALL_S) return 1 - (t / FALL_S) ** 2;
  let left = t - FALL_S;
  for (let speed = BOUNCE, n = 0; n < BOUNCES; n++, speed *= BOUNCE) {
    const duration = 2 * FALL_S * speed;
    if (left < duration) {
      const u = left / duration;
      return Math.max(0, speed * speed * 4 * u * (1 - u));
    }
    left -= duration;
  }
  return 0;
}

/** Seconds a piece waits before it starts: evenly spread, and always the same for one piece. */
export const dropDelay = (noradId: number): number => ((noradId * 0.618034) % 1) * SPREAD_S;

/**
 * Distance from the Earth's centre to draw a piece at, `sinceStart` seconds into the animation, when
 * its place is at `radius`. Null while the piece has not started and is not visible yet.
 */
export function dropRadius(radius: number, sinceStart: number, noradId: number): number | null {
  if (sinceStart >= DROP_SECONDS) return radius;
  const t = sinceStart - dropDelay(noradId);
  return t < 0 ? null : radius + DROP_FROM * dropHeight(t);
}
