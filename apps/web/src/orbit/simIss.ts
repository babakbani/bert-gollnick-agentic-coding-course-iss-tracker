// Helpers for showing the ISS at a simulated time (F028). Pure.
const EARTH_RADIUS_KM = 6371;

/** Minutes per orbit from TLE line 2's mean motion (revolutions per day, columns 53 to 63). */
export function periodFromTle(line2: string): number | null {
  const mm = Number(line2.slice(52, 63));
  return Number.isFinite(mm) && mm > 0 ? 1440 / mm : null;
}

/** Cylindrical shadow model: behind the Earth (away from the Sun) and within one Earth radius of the axis. */
export function inEarthShadow(p: readonly number[], sunDir: readonly number[]): boolean {
  const along = p[0]! * sunDir[0]! + p[1]! * sunDir[1]! + p[2]! * sunDir[2]!;
  if (along >= 0) return false;
  const perp = Math.hypot(p[0]! - along * sunDir[0]!, p[1]! - along * sunDir[1]!, p[2]! - along * sunDir[2]!);
  return perp < EARTH_RADIUS_KM;
}
