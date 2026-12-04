// Low-precision solar position (Astronomical Almanac / NOAA), accurate to well under 1 degree.
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const mod360 = (x: number) => ((x % 360) + 360) % 360;

/** Latitude and longitude (degrees) where the Sun is directly overhead at `date`. */
export function subsolarPoint(date: Date): { lat: number; lon: number } {
  const n = date.getTime() / 86_400_000 + 2440587.5 - 2451545.0; // days since J2000.0
  const L = mod360(280.46 + 0.9856474 * n); // mean longitude
  const g = rad(mod360(357.528 + 0.9856003 * n)); // mean anomaly
  const lambda = rad(L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)); // ecliptic longitude
  const eps = rad(23.439 - 0.0000004 * n); // obliquity
  const decl = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const ra = deg(Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)));
  const gmst = mod360(280.46061837 + 360.98564736629 * n);
  const lon = mod360(ra - gmst + 180) - 180;
  return { lat: deg(decl), lon };
}
