// Tapered, fading ISS trail (F029). Pure maths: no three.js.
export type Vec3 = readonly [number, number, number] | readonly number[];

const MAX_WIDTH = 0.012; // scene units (Earth radius = 1)
const MAX_OPACITY = 0.9;
const PREDICTION_OPACITY = 0.8;

/** Width and opacity of trail point `i` of `n`, where 0 is the oldest and n - 1 sits at the ISS. */
export function taper(i: number, n: number): { width: number; opacity: number } {
  const s = n <= 1 ? 1 : i / (n - 1);
  return { width: MAX_WIDTH * s, opacity: MAX_OPACITY * s ** 1.5 };
}

/** Opacity of predicted-orbit point `j` of `m`: invisible at the ISS, full a quarter of the way along. */
export function fadeIn(j: number, m: number): number {
  if (m <= 1) return PREDICTION_OPACITY;
  return PREDICTION_OPACITY * Math.min(1, j / (0.25 * (m - 1)));
}

const sub = (a: Vec3, b: Vec3): number[] => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
const cross = (a: number[], b: number[]): number[] => [
  a[1]! * b[2]! - a[2]! * b[1]!,
  a[2]! * b[0]! - a[0]! * b[2]!,
  a[0]! * b[1]! - a[1]! * b[0]!,
];

/**
 * Two vertices per point, p + side * w / 2 then p - side * w / 2, where side is perpendicular to
 * both the trail direction and the direction to the camera, so the strip always faces the viewer.
 * Where side is undefined (repeated points, looking along the trail) the previous one is reused.
 */
export function ribbonVertices(points: Vec3[], camera: Vec3, widths: number[], out: number[] = []): number[] {
  out.length = 0;
  let side = [0, 1, 0];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p = points[i]!;
    const tangent = sub(points[Math.min(n - 1, i + 1)]!, points[Math.max(0, i - 1)]!);
    const c = cross(tangent, sub(camera, p));
    const len = Math.hypot(c[0]!, c[1]!, c[2]!);
    if (len > 1e-12) side = [c[0]! / len, c[1]! / len, c[2]! / len];
    const h = (widths[i] ?? 0) / 2;
    out.push(p[0]! + side[0]! * h, p[1]! + side[1]! * h, p[2]! + side[2]! * h);
    out.push(p[0]! - side[0]! * h, p[1]! - side[1]! * h, p[2]! - side[2]! * h);
  }
  return out;
}
