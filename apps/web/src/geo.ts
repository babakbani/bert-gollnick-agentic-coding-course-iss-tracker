// Pure coordinate helpers: no three.js or DOM imports, so Vitest can test them in Node.
//
// Convention (see CLAUDE.md): Y-up. Lat 0 / lon 0 lies on +X, the North Pole on +Y,
// lon 90E on -Z. Earth stays fixed in lat/lon; rotate the texture to match, not the formula.

export const EARTH_RADIUS_KM = 6371;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const toRad = (deg: number): number => (deg * Math.PI) / 180;

/**
 * Convert latitude and longitude (degrees) and altitude (km) to scene coordinates,
 * with the Earth's surface at `radius` scene units.
 */
export function latLonToVector3(
  latDeg: number,
  lonDeg: number,
  altitudeKm = 0,
  radius = 1,
): Vec3 {
  if (latDeg < -90 || latDeg > 90) throw new RangeError(`latitude out of range: ${latDeg}`);
  const r = radius * (1 + altitudeKm / EARTH_RADIUS_KM);
  const lat = toRad(latDeg);
  const lon = toRad(lonDeg);
  return {
    x: r * Math.cos(lat) * Math.cos(lon),
    y: r * Math.sin(lat),
    z: -r * Math.cos(lat) * Math.sin(lon),
  };
}
