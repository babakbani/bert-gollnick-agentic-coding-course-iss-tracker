import { latLonToVector3, type Vec3 } from '../geo';

export interface MarkerOptions {
  radius: number; // globe radius in scene units
  altitudeScale: number; // 1 = true scale; real ISS altitude is only about 6.6 percent of R
}

export const MARKER_DEFAULTS: MarkerOptions = { radius: 1, altitudeScale: 5 };

/** Scene position of the ISS marker, with the altitude exaggerated so it floats visibly. */
export function markerPosition(lat: number, lon: number, altitudeKm: number, opts = MARKER_DEFAULTS): Vec3 {
  return latLonToVector3(lat, lon, altitudeKm * opts.altitudeScale, opts.radius);
}
