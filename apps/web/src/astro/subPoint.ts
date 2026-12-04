// Sky directions in the Earth-fixed scene (F018). A body's direction is the point on Earth
// it is directly above (its sub-point): latitude = declination, longitude = RA - GMST.

const mod360 = (x: number) => ((x % 360) + 360) % 360;

/** Days since J2000.0 (2000-01-01 12:00 UTC). */
export const daysSinceJ2000 = (date: Date): number => date.getTime() / 86_400_000 + 2440587.5 - 2451545.0;

/** Greenwich mean sidereal time in degrees (0..360). Same formula as sun.ts. */
export const gmstDegrees = (date: Date): number => mod360(280.46061837 + 360.98564736629 * daysSinceJ2000(date));

export function raDecToSubPoint(raDeg: number, decDeg: number, date: Date): { lat: number; lon: number } {
  return { lat: decDeg, lon: mod360(raDeg - gmstDegrees(date) + 180) - 180 };
}

/** Ecliptic (of date) longitude/latitude to equatorial RA/Dec, all in degrees. */
export function eclipticToEquatorial(lonDeg: number, latDeg: number, date: Date): { ra: number; dec: number } {
  const r = Math.PI / 180;
  const T = daysSinceJ2000(date) / 36525;
  const eps = (23.439291 - 0.0130042 * T) * r;
  const l = lonDeg * r;
  const b = latDeg * r;
  const ra = Math.atan2(Math.sin(l) * Math.cos(eps) - Math.tan(b) * Math.sin(eps), Math.cos(l));
  const dec = Math.asin(Math.sin(b) * Math.cos(eps) + Math.cos(b) * Math.sin(eps) * Math.sin(l));
  return { ra: mod360(ra / r), dec: dec / r };
}
