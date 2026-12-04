// Pure geometry helpers: no three.js or DOM, so Vitest can test them in Node.

export const EARTH_RADIUS_KM = 6371;

const toRad = (deg) => (deg * Math.PI) / 180;

/**
 * Convert latitude/longitude (degrees) and altitude (km) to scene coordinates.
 * Y-up (three.js convention): north pole is +Y, lat 0 / lon 0 is +Z, lon 90E is +X.
 * The Earth's surface sits at `radius` scene units.
 * @returns {{x:number, y:number, z:number}}
 */
export function latLonToVector3(latDeg, lonDeg, altitudeKm = 0, radius = 1) {
  if (latDeg < -90 || latDeg > 90) throw new RangeError(`latitude out of range: ${latDeg}`);
  const r = radius * (1 + altitudeKm / EARTH_RADIUS_KM);
  const lat = toRad(latDeg);
  const lon = toRad(lonDeg);
  return {
    x: r * Math.cos(lat) * Math.sin(lon),
    y: r * Math.sin(lat),
    z: r * Math.cos(lat) * Math.cos(lon),
  };
}
