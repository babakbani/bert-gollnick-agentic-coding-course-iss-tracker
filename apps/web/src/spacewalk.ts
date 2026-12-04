// Pure maths for the spacewalking astronaut (F013): no three.js, no DOM.
import type { Vec3 } from './geo';

export const SWAY_PERIOD_MS = 8000;

const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const scale = (a: Vec3, k: number): Vec3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const normalize = (a: Vec3): Vec3 => scale(a, 1 / (Math.hypot(a.x, a.y, a.z) || 1));

/**
 * Astronaut position beside the ISS at time `timeMs`, plus the tether's curve control point.
 * The astronaut sways on a small arc in the plane tangent to the Earth (0.08 to 0.10 away)
 * with a slight outward lift, so it always stays on the space side of the station.
 */
export function spacewalkPose(iss: Vec3, timeMs: number): { astronaut: Vec3; control: Vec3 } {
  const up = normalize(iss);
  const ref = Math.abs(up.y) > 0.99 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  const east = normalize(cross(ref, up));
  const north = cross(up, east);

  const phase = (2 * Math.PI * (timeMs % SWAY_PERIOD_MS)) / SWAY_PERIOD_MS;
  const angle = 0.9 * Math.sin(phase); // sway left and right
  const reach = 0.09 + 0.01 * Math.sin(2 * phase); // 0.08 to 0.10
  const lift = 0.02 + 0.01 * Math.sin(phase); // 0.01 to 0.03, always outward

  const offset = add(
    add(scale(east, reach * Math.cos(angle)), scale(north, reach * Math.sin(angle))),
    scale(up, lift),
  );
  const astronaut = add(iss, offset);
  const control = add(add(iss, scale(offset, 0.5)), scale(up, 0.03)); // tether bows away from Earth
  return { astronaut, control };
}

/** Points along the quadratic Bezier from `a` to `b` with control point `c`. */
export function tetherPoints(a: Vec3, c: Vec3, b: Vec3, segments = 24): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const u = 1 - t;
    pts.push({
      x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
      y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
      z: u * u * a.z + 2 * u * t * c.z + t * t * b.z,
    });
  }
  pts[0] = { ...a };
  pts[segments] = { ...b };
  return pts;
}
