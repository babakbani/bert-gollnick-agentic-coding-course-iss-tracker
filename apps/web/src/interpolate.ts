export interface LatLon {
  lat: number;
  lon: number;
}

/** Wrap a longitude into -180..180. */
export const wrapLon = (lon: number): number => ((((lon + 180) % 360) + 360) % 360) - 180;

/** Linear interpolation in lat/lon, taking the short way across the 180 degree meridian. */
export function lerpLatLon(a: LatLon, b: LatLon, t: number): LatLon {
  const dLon = wrapLon(b.lon - a.lon);
  const lon = wrapLon(a.lon + dLon * t);
  return { lat: a.lat + (b.lat - a.lat) * t, lon: t === 1 ? wrapLon(b.lon) : lon };
}

/** Smoothstep ease, clamped to 0..1. */
export function easeInOut(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}
