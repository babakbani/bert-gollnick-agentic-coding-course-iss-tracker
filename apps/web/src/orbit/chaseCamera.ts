// ISS lock view (F025): a camera that hovers behind and above the ISS, looking ahead along its
// track, with the local vertical as "up", so the Earth flows beneath a still station. Pure maths.
export type Vec3 = [number, number, number];

export interface ChaseOptions {
  back?: number; // distance behind the ISS along its track (Earth radius = 1)
  rise?: number; // height above the ISS along the local vertical
  lead?: number; // how far ahead of the ISS the camera looks
  pitchDeg?: number; // when set, look this many degrees below the local horizontal instead (F035)
}
export const CHASE_DEFAULTS = { back: 0.35, rise: 0.15, lead: 0.5 } as const;
/** Lock view looks this far below the local horizontal, so more of the Earth fills the screen (F035). */
export const LOCK_PITCH_DEG = 30;

const len = (v: Vec3) => Math.hypot(v[0], v[1], v[2]);
const EPS = 1e-9;

/** Camera position, look-at point and up vector, or null when the direction of travel is unusable. */
export function chasePose(p: Vec3, v: Vec3, opts: ChaseOptions = {}): { position: Vec3; lookAt: Vec3; up: Vec3 } | null {
  const { back, rise, lead, pitchDeg } = { ...CHASE_DEFAULTS, ...opts };
  const pl = len(p);
  if (pl < EPS) return null;
  const up: Vec3 = [p[0] / pl, p[1] / pl, p[2] / pl];
  const vUp = v[0] * up[0] + v[1] * up[1] + v[2] * up[2];
  const flat: Vec3 = [v[0] - vUp * up[0], v[1] - vUp * up[1], v[2] - vUp * up[2]];
  const fl = len(flat);
  if (fl < EPS) return null;
  const ahead: Vec3 = [flat[0] / fl, flat[1] / fl, flat[2] / fl];
  const at = (a: number, b: number): Vec3 => [0, 1, 2].map((i) => p[i]! + ahead[i]! * a + up[i]! * b) as Vec3;
  const position = at(-back, rise);
  if (pitchDeg === undefined) return { position, lookAt: at(lead, 0), up };
  // F035: 1 unit along a ray tilted pitchDeg below the horizontal (camera.lookAt only needs the direction).
  const t = (pitchDeg * Math.PI) / 180;
  const lookAt = [0, 1, 2].map((i) => position[i]! + ahead[i]! * Math.cos(t) - up[i]! * Math.sin(t)) as Vec3;
  return { position, lookAt, up };
}

/** Unit direction from one position to a later one, or null when they are the same. */
export function travelDirection(now: Vec3, later: Vec3): Vec3 | null {
  const d: Vec3 = [later[0] - now[0], later[1] - now[1], later[2] - now[2]];
  const l = len(d);
  return l < EPS ? null : [d[0] / l, d[1] / l, d[2] / l];
}

/** Follow view tilt out of the orbit plane (F033): the orbit then looks like a half-height ellipse. */
export const FOLLOW_TILT_DEG = 30;

/**
 * Direction from the Earth's centre to the follow camera (F033): towards the ISS, tilted by
 * `tiltDeg` towards the orbit normal (p x v), so the orbit is not seen edge-on as a straight line.
 * Null when there is no usable orbit plane.
 */
export function followDirection(p: Vec3, v: Vec3, tiltDeg: number): Vec3 | null {
  const pl = len(p);
  if (pl < EPS) return null;
  const n: Vec3 = [p[1] * v[2] - p[2] * v[1], p[2] * v[0] - p[0] * v[2], p[0] * v[1] - p[1] * v[0]];
  const nl = len(n);
  if (nl < EPS) return null;
  const t = (tiltDeg * Math.PI) / 180;
  const c = Math.cos(t) / pl;
  const s = Math.sin(t) / nl;
  return [0, 1, 2].map((i) => p[i]! * c + n[i]! * s) as Vec3;
}
