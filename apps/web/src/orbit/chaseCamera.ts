// ISS lock view (F025): a camera that hovers behind and above the ISS, looking ahead along its
// track, with the local vertical as "up", so the Earth flows beneath a still station. Pure maths.
export type Vec3 = [number, number, number];

export interface ChaseOptions {
  back?: number; // distance behind the ISS along its track (Earth radius = 1)
  rise?: number; // height above the ISS along the local vertical
  lead?: number; // how far ahead of the ISS the camera looks
}
export const CHASE_DEFAULTS = { back: 0.35, rise: 0.15, lead: 0.5 } as const;

const len = (v: Vec3) => Math.hypot(v[0], v[1], v[2]);
const EPS = 1e-9;

/** Camera position, look-at point and up vector, or null when the direction of travel is unusable. */
export function chasePose(p: Vec3, v: Vec3, opts: ChaseOptions = {}): { position: Vec3; lookAt: Vec3; up: Vec3 } | null {
  const { back, rise, lead } = { ...CHASE_DEFAULTS, ...opts };
  const pl = len(p);
  if (pl < EPS) return null;
  const up: Vec3 = [p[0] / pl, p[1] / pl, p[2] / pl];
  const vUp = v[0] * up[0] + v[1] * up[1] + v[2] * up[2];
  const flat: Vec3 = [v[0] - vUp * up[0], v[1] - vUp * up[1], v[2] - vUp * up[2]];
  const fl = len(flat);
  if (fl < EPS) return null;
  const ahead: Vec3 = [flat[0] / fl, flat[1] / fl, flat[2] / fl];
  const at = (a: number, b: number): Vec3 => [0, 1, 2].map((i) => p[i]! + ahead[i]! * a + up[i]! * b) as Vec3;
  return { position: at(-back, rise), lookAt: at(lead, 0), up };
}

/** Unit direction from one position to a later one, or null when they are the same. */
export function travelDirection(now: Vec3, later: Vec3): Vec3 | null {
  const d: Vec3 = [later[0] - now[0], later[1] - now[1], later[2] - now[2]];
  const l = len(d);
  return l < EPS ? null : [d[0] / l, d[1] / l, d[2] / l];
}
