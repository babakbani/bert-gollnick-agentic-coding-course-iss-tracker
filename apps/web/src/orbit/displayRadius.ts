// One altitude-to-scene mapping for every object (ISS, satellites, debris), so their real
// order is kept: up to 2,000 km altitude is exaggerated 5x (as the ISS marker always was);
// above that it is compressed logarithmically so GPS and geostationary orbits stay on screen.
const EARTH_RADIUS_KM = 6371;
const SCALE = 5;
const KNEE_KM = 2000;
const KNEE_R = 1 + (SCALE * KNEE_KM) / EARTH_RADIUS_KM; // about 2.57
const LOG_GAIN = 1.7;
const LOG_SPAN_KM = 2000;

export function displayRadius(altitudeKm: number): number {
  const alt = Math.max(0, altitudeKm);
  if (alt <= KNEE_KM) return 1 + (SCALE * alt) / EARTH_RADIUS_KM;
  return KNEE_R + LOG_GAIN * Math.log1p((alt - KNEE_KM) / LOG_SPAN_KM);
}

/** Inverse of displayRadius: a drawn radius back to km above the surface (F021). */
export function altitudeFromDisplayRadius(r: number): number {
  if (r <= 1) return 0;
  if (r <= KNEE_R) return ((r - 1) * EARTH_RADIUS_KM) / SCALE;
  return KNEE_KM + LOG_SPAN_KM * Math.expm1((r - KNEE_R) / LOG_GAIN);
}
