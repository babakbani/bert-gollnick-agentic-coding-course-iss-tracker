// Which points the ISS trail shows (F031). Pure: plain [x, y, z] arrays, no three.js.
// Live fixes are always recorded, but they only replace the drawn trail while the app clock is
// live; while time is sped up (F028) the simulated trail stays.
import { createTrail, TRAIL_CAP } from './trail';

export type P = readonly [number, number, number];

export function createTrailSource(cap = TRAIL_CAP) {
  const live = createTrail<P>(cap);
  return {
    /** Record a live fix; returns the points to draw, or null to keep the current (simulated) trail. */
    onLiveFix(p: P, isLive: boolean): readonly P[] | null {
      live.push(p);
      return isLive ? live.points() : null;
    },
    onSimulated: (points: readonly P[]): readonly P[] => points,
    onBackToLive: (): readonly P[] => live.points(),
  };
}

/**
 * End the trail at the marker (`head`), replacing the newest point, but only when the head is
 * within `maxGap` of it. A far head (sped-up time, a gap after a hidden tab) is never joined,
 * so no straight line is drawn through the globe.
 */
export function attachHead(points: readonly P[], head: P, maxGap: number): readonly P[] {
  const last = points[points.length - 1];
  if (!last) return points;
  const gap = Math.hypot(head[0] - last[0], head[1] - last[1], head[2] - last[2]);
  return gap <= maxGap ? [...points.slice(0, -1), head] : points;
}
