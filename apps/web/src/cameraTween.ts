// Animated reset (F022): the camera turns back to the start view along a great circle,
// starting slowly, fastest halfway, slowing to a stop. Pure maths, no three.js or DOM.
import { easeInOut } from './interpolate';

export type Vec3 = [number, number, number];
/** Camera = target + dir * distance (dir is a unit vector). */
export interface View {
  dir: Vec3;
  distance: number;
  target: Vec3;
}

const HALF_DEGREE = (0.5 * Math.PI) / 180;

/** Seconds for the reset: longer for bigger turns and big zoom changes; 0 if already there. */
export function resetDuration(angleRad: number, fromDist: number, toDist: number): number {
  const ratio = Math.max(fromDist / toDist, toDist / fromDist);
  if (angleRad < HALF_DEGREE && ratio < 1.01) return 0;
  return Math.min(2.4, 0.8 + (1.2 * angleRad) / Math.PI + (ratio > 2 ? 0.4 : 0));
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const angleBetween = (a: Vec3, b: Vec3): number => Math.acos(Math.min(1, Math.max(-1, dot(unit(a), unit(b)))));

/** Rotate v about the unit axis k by angle a (Rodrigues' formula). */
function rotate(v: Vec3, k: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const kv = dot(k, v);
  const cross: Vec3 = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return [0, 1, 2].map((i) => v[i]! * c + cross[i]! * s + k[i]! * kv * (1 - c)) as Vec3;
}

/**
 * Direction a fraction t of the way from a to b along the great circle. For almost opposite
 * directions the turn goes about +Y (a sideways spin), or about +X when both lie on the Y axis.
 */
export function slerpDirection(a: Vec3, b: Vec3, t: number): Vec3 {
  const ua = unit(a);
  const ub = unit(b);
  const theta = angleBetween(ua, ub);
  if (theta < 1e-9) return ua;
  if (theta > Math.PI - HALF_DEGREE) {
    const axis: Vec3 = Math.abs(ua[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0];
    return rotate(ua, axis, t * theta);
  }
  const s = Math.sin(theta);
  const wa = Math.sin((1 - t) * theta) / s;
  const wb = Math.sin(t * theta) / s;
  return [wa * ua[0] + wb * ub[0], wa * ua[1] + wb * ub[1], wa * ua[2] + wb * ub[2]];
}

/** Distance zoomed evenly on a log scale, so zooming in and out feel the same. */
export function lerpDistanceLog(from: number, to: number, t: number): number {
  if (t <= 0) return from;
  if (t >= 1) return to;
  return from * (to / from) ** t;
}

/** The view `elapsed` seconds into a reset of `duration` seconds. */
export function tweenFrame(start: View, end: View, duration: number, elapsed: number): View & { done: boolean } {
  if (duration <= 0 || elapsed >= duration) {
    return { dir: [...end.dir], distance: end.distance, target: [...end.target], done: true };
  }
  const p = easeInOut(elapsed / duration);
  return {
    dir: slerpDirection(start.dir, end.dir, p),
    distance: lerpDistanceLog(start.distance, end.distance, p),
    target: [0, 1, 2].map((i) => start.target[i]! + (end.target[i]! - start.target[i]!) * p) as Vec3,
    done: false,
  };
}
